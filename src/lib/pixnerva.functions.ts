import { SITE_ORIGIN } from "@/lib/site-origin";
import { createServerFn } from '@tanstack/react-start';
import { getRequest } from '@tanstack/react-start/server';
import { z } from 'zod';
import { accessSchema, hashToken, orderSchema, totalCents } from './checkout-rules';

// Pix creation/check for whichever gateway is active (new orders) or recorded on the order (existing ones).
type AttemptMeta = { gateway?: string; isRetry?: boolean; providerMs?: number; reason?: string };
type CreateResult = { order: { id: string; status: string; code: string | null; image: string | null; expiresAt: string | null; amount: number } } | { error: string; retry?: boolean; restart?: boolean; hold?: boolean };

export const createPix = createServerFn({method:'POST'}).inputValidator(orderSchema).handler(async ({data}): Promise<CreateResult> => {
 const started = Date.now(); const meta: AttemptMeta = {};
 let result: CreateResult;
 try { result = await runCreatePix(data, meta); }
 catch (error) { meta.reason = error instanceof Error ? error.message.slice(0, 120) : 'unknown'; result = {error:'Gerando um novo Pix…', restart:true}; }
 // Attempt history for the admin panel; never let logging break the checkout.
 try {
  const outcome = 'order' in result ? 'sucesso' : result.retry ? 'aguardando' : result.restart ? 'falha' : 'erro';
  const {supabaseAdmin} = await import('@/integrations/supabase/client.server');
  await supabaseAdmin.from('pix_attempts').insert({ order_id: data.id, gateway: meta.gateway ?? 'desconhecido', outcome, is_retry: !!meta.isRetry, total_ms: Date.now() - started, provider_ms: meta.providerMs ?? null, reason: meta.reason ?? ('error' in result ? result.error : null) });
 } catch { /* ignore */ }
 return result;
});

async function runCreatePix(data: z.infer<typeof orderSchema>, meta: AttemptMeta): Promise<CreateResult> {
 const request = getRequest();
 const origin = request.headers.get('origin');
 // The Vercel mirror (triboamare.shop) forwards requests here with its own Origin.
 const MIRRORS = ['https://triboamare.shop','https://www.triboamare.shop'];
 if (origin && origin !== new URL(request.url).origin && !MIRRORS.includes(origin)) return {error:'Solicitação inválida.'};
 const g = await import('./gateways.server');
 const accessHash = await hashToken(data.token);
 const {supabaseAdmin} = await import('@/integrations/supabase/client.server');
 const dto = (row: {id:string; status:string; pix_code:string|null; pix_image:string|null; expires_at:string|null; amount:number}) => ({order:{id:row.id,status:row.status,code:row.pix_code,image:row.pix_image,expiresAt:row.expires_at,amount:row.amount}});
 const t0 = Date.now();
 // Read the order and the active gateway in parallel to save a database round-trip.
 const [{data:existing,error:readError}, activeGw, webhookToken] = await Promise.all([
  supabaseAdmin.from('payment_orders').select('id,access_hash,webhook_hash,status,pix_code,pix_image,expires_at,amount,created_at,customer,address,gateway').eq('id',data.id).maybeSingle(),
  g.activeGateway(),
  hashToken(`pixnerva-webhook:${data.token}`),
 ]);
 if(readError) { console.error('Pix order lookup failed', { code: readError.code, message: readError.message.slice(0, 160) }); return {error:'Não foi possível consultar o pedido. Tente novamente.'}; }
 const gateway = existing ? g.asGateway(existing.gateway) : activeGw;
 meta.gateway = gateway; meta.isRetry = !!existing;
 const key = g.gatewayKey(gateway);
 if (!key) return {error:'Pagamento indisponível. Tente novamente mais tarde.'};
 if (existing) {
  if (existing.access_hash !== accessHash) return {error:'Solicitação inválida.'};
  if (existing.pix_code) return dto(existing);
  if (gateway === 'elevypay') return {error:'A cobrança está sendo conferida. Aguarde ou entre em contato com a loja.', hold:true};
  // A first request may still be waiting on the gateway (e.g. a proxy cut the connection): wait for it to save the code.
  if (Date.now() - Date.parse(existing.created_at) < 25_000) {
   for (let i = 0; i < 4; i++) {
    await new Promise(r => setTimeout(r, 1000));
    const {data:again} = await supabaseAdmin.from('payment_orders').select('id,status,pix_code,pix_image,expires_at,amount').eq('id',data.id).maybeSingle();
    if (again?.pix_code) return dto(again);
   }
   return {error:'Gerando seu Pix, aguarde alguns segundos…', retry:true};
  }
  // Retry only within the idempotency window, with the original saved request.
  if (Date.now() - Date.parse(existing.created_at) >= 23 * 3600e3 || existing.webhook_hash !== await hashToken(webhookToken)) return {error:'Esta cobrança precisa ser conferida pela loja antes de uma nova tentativa.'};
  // FlevoPag has no idempotency key: never create a second charge for the same reference.
  try { if (await g.chargeExists(gateway, key, data.id)) return {error:'Gerando um novo Pix…', restart:true}; }
  catch { return {error:'Gerando seu Pix, aguarde alguns segundos…', retry:true}; }
 }
 const amount = existing?.amount ?? totalCents(data.quantity, data.shipping, data.addons, data.option, data.extraHelmets);
 if (!existing) {
  const found = data.leadId && data.leadSecret ? await supabaseAdmin.from('leads').select('advertising_blocked,secret_hash').eq('id',data.leadId).maybeSingle() : null;
  // Link a lead only when the buyer proves ownership with that lead's private secret.
  const lead = found?.data && found.data.secret_hash === await hashToken(data.leadSecret ?? '') ? found : null;
  const ownedLeadId = lead ? data.leadId : null;
  const advertisingBlocked = request.headers.get('sec-gpc') === '1' || lead?.data?.advertising_blocked !== false;
  const {error:insertError} = await supabaseAdmin.from('payment_orders').insert({id:data.id,access_hash:accessHash,webhook_hash:await hashToken(webhookToken),option_name:data.option,quantity:data.quantity,shipping:data.shipping,addons:data.addons,extra_helmets:data.extraHelmets,amount,customer:data.customer,address:data.address,gateway,lead_id:ownedLeadId ?? null,advertising_blocked:advertisingBlocked,tracking_parameters:data.trackingParameters ?? {},utmify_enabled:!!process.env['UTMIFY_API_TOKEN']});
  if (insertError) return {error:'Não foi possível iniciar o pagamento. Tente novamente.'};
 }
 try {
  const t1 = Date.now();
  const charge = await g.createCharge(gateway, key, {reference:data.id, idempotencyKey:data.id, amount, customer:existing?.customer ?? data.customer, address:existing?.address ?? data.address, postbackUrl:`${SITE_ORIGIN}/api/public/pixnerva/webhook?order=${data.id}&token=${webhookToken}`});
  const t2 = Date.now(); meta.providerMs = t2 - t1;
  // The QR is drawn in the browser from the official code, so the heavy provider image is not stored or sent.
  const row = {id:data.id, status:'pending', pix_code:charge.code, pix_image:null, expires_at:charge.expiresAt, amount};
  const {error} = await supabaseAdmin.from('payment_orders').update({pix_code:row.pix_code,pix_image:row.pix_image,expires_at:row.expires_at,provider_id:charge.providerId,updated_at:new Date().toISOString()}).eq('id',data.id);
  if (error) throw new Error('Payment persistence failed');
  console.log('Pix timing', { gateway, prepMs: t1 - t0, providerMs: t2 - t1, saveMs: Date.now() - t2 });
  return dto(row);
 } catch (error) {
  meta.reason = error instanceof z.ZodError ? 'Resposta inválida do gateway' : error instanceof Error ? (error.name === 'TimeoutError' ? 'Gateway não respondeu (tempo esgotado)' : error.message.slice(0, 120)) : 'desconhecido';
  console.error('Pix creation failed', { orderId: data.id, gateway, reason: error instanceof z.ZodError ? 'invalid provider response' : error instanceof Error ? error.message.slice(0, 60) : 'unknown' });
  if (gateway === 'elevypay') return {error:'Não foi possível concluir a geração. Aguarde a conferência da loja antes de tentar novamente.', hold:true};
  if (error instanceof Error && error.message === 'Provider HTTP 429') return {error:'Gerando seu Pix, aguarde alguns segundos…', retry:true};
  // An unpaid duplicate charge costs nothing, while a stuck customer loses the sale: start a fresh order.
  return {error:'Gerando um novo Pix…', restart:true};
 }
}

export const checkPix = createServerFn({method:'POST'}).inputValidator(accessSchema).handler(async ({data})=>{
 const accessHash = await hashToken(data.token);
 const {supabaseAdmin} = await import('@/integrations/supabase/client.server');
 const {data:found} = await supabaseAdmin.from('payment_orders').select('id,status,amount,provider_id,gateway,updated_at').eq('id',data.id).eq('access_hash',accessHash).maybeSingle();
 if (!found) return {error:'Pedido não encontrado.'};
 const {updated_at, ...order} = found;
 void updated_at;
 // KirvusPay blocks the whole account when polled often: only the webhook and the paced reconcile job read it.
 if (order.gateway === 'kirvuspay') return {status:order.status,amount:order.amount};
 try {
  const { refreshOrderStatus } = await import('./payment-status.server');
  const status = await refreshOrderStatus(order);
  if(status==='approved'){const {reportPaidOrder}=await import('./tiktok-events.server');await reportPaidOrder(order.id).catch(()=>{});}
  return {status,amount:order.amount};
 } catch (error) { if (order.gateway === 'kirvuspay') return {status:order.status,amount:order.amount}; console.error('Pix status check failed', { orderId: data.id, reason: error instanceof z.ZodError ? 'invalid provider response' : error instanceof Error ? error.name : 'unknown' }); return {error:'Não foi possível confirmar o pagamento agora. Aguarde e consulte novamente.'};}
});

// Called after the QR is displayed, so an external analytics outage cannot delay Pix generation.
// The durable server queue still delivers when the browser closes before making this call.
export const reportGeneratedPix = createServerFn({method:'POST'}).inputValidator(accessSchema).handler(async ({data})=>{
 const {supabaseAdmin} = await import('@/integrations/supabase/client.server');
 const {data:order} = await supabaseAdmin.from('payment_orders').select('id').eq('id',data.id).eq('access_hash',await hashToken(data.token)).maybeSingle();
 if (!order) return {ok:false};
 await import('./utmify.server').then(m => m.reportUtmifyOrder(order.id)).catch(() => {});
 return {ok:true};
});
