import { createFileRoute } from '@tanstack/react-router';
import { hashToken } from '@/lib/checkout-rules';

// Shared payment notification endpoint for every gateway; the per-order token authorizes the call.
export const Route = createFileRoute('/api/public/pixnerva/webhook')({
 server:{handlers:{POST:async ({request})=>{
  const url = new URL(request.url);
  if (url.searchParams.get('gw') === 'riccopay') return riccopayShared(request);
  if (url.searchParams.get('gw') === 'kirvuspay') return kirvuspayShared(request, url.searchParams.get('key'));
  const id = url.searchParams.get('order'); const token = url.searchParams.get('token');
  if (!id || !token || !/^[a-f0-9]{64}$/.test(token)) return new Response('Unauthorized',{status:401});
  const {supabaseAdmin} = await import('@/integrations/supabase/client.server');
  const {data:order} = await supabaseAdmin.from('payment_orders').select('id,status,amount,provider_id,gateway').eq('id',id).eq('webhook_hash',await hashToken(token)).maybeSingle();
  if (!order) return new Response('Unauthorized',{status:401});
  if (order.gateway === 'elevypay') {
   const { elevypayWebhookMatches } = await import('@/lib/elevypay.server');
   const raw = await request.json().catch(() => null);
   if (!elevypayWebhookMatches(raw, order.provider_id, order.amount)) return new Response('ignored');
  }
  // Never trust the webhook payload: re-query the order's gateway with our key for the authoritative status.
  try {
   if (order.gateway === 'kirvuspay') {
    // KirvusPay forbids polling, so trust its notification only after the per-order secret token matched
    // and the payload's transaction id and amount equal what we stored for this order.
    const raw = await request.json().catch(()=>null);
    console.log('KirvusPay webhook', { orderId: id });
    const { kirvuspayWebhookStatus } = await import('@/lib/kirvuspay.server');
    const verified = kirvuspayWebhookStatus(raw, order.provider_id ?? '', order.amount);
    if (!verified) return new Response('ignored');
    const { persistVerifiedStatus } = await import('@/lib/payment-status.server');
    const status = await persistVerifiedStatus(order, verified);
    if (status === 'approved') { const {reportPaidOrder} = await import('@/lib/tiktok-events.server'); await reportPaidOrder(id).catch(()=>{}); await import('@/lib/tiktok-events.server').then(m=>m.catchUpPaidOrders()).catch(()=>{}); }
    return new Response('ok');
   }
   const { refreshOrderStatus } = await import('@/lib/payment-status.server');
   const status = await refreshOrderStatus(order);
   if (status === 'approved') { const {reportPaidOrder} = await import('@/lib/tiktok-events.server'); await reportPaidOrder(id).catch(()=>{}); await import('@/lib/tiktok-events.server').then(m=>m.catchUpPaidOrders()).catch(()=>{}); }
   return new Response('ok');
  } catch (error) {console.error('Payment notification failed', { orderId: id, reason: error instanceof Error ? error.name : 'unknown' }); return new Response('Retry later',{status:503});}
 }}}
});

async function riccopayShared(request: Request) {
 const secret = process.env['RICCOPAY_WEBHOOK_SECRET'];
 const rawBody = await request.text();
 const { verifyRiccopaySignature } = await import('@/lib/riccopay.server');
 if (!secret || !await verifyRiccopaySignature(secret, request.headers.get('X-RiccoPay-Signature'), rawBody)) return new Response('Unauthorized', { status: 401 });
 let event: { type?: string; data?: { object?: { id?: string; amount?: number } } };
 try { event = JSON.parse(rawBody); } catch { return new Response('Invalid JSON', { status: 400 }); }
 if (event.type === 'webhook.test') return new Response('ok');
 const charge = event.data?.object;
 if (!charge?.id) return new Response('ignored');
 const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
 const { data: order, error } = await supabaseAdmin.from('payment_orders').select('id,status,amount,provider_id,gateway').eq('gateway', 'riccopay').eq('provider_id', charge.id).maybeSingle();
 if (error) return new Response('Retry later', { status: 503 });
 if (!order) return new Response('Retry later', { status: 503 });
 if (charge.amount !== order.amount) return new Response('Amount mismatch', { status: 400 });
 try {
  const { refreshOrderStatus } = await import('@/lib/payment-status.server');
  const status = await refreshOrderStatus(order, 8000);
  // Conversion delivery has its own persisted retries; acknowledge the payment first.
  if (status === 'approved') { const { reportPaidOrder } = await import('@/lib/tiktok-events.server'); await reportPaidOrder(order.id).catch(() => {}); await import('@/lib/tiktok-events.server').then(m => m.catchUpPaidOrders()).catch(() => {}); }
  return new Response('ok');
 } catch { return new Response('Retry later', { status: 503 }); }
}

// Shared KirvusPay notification URL: authorized by a key derived from our secret, then the order is found by the
// transaction id we saved and the status is re-read from KirvusPay (payload only as fallback if the query fails).
async function kirvuspayShared(request: Request, key: string | null) {
 const g = await import('@/lib/gateways.server');
 const secret = g.gatewayKey('kirvuspay');
 const k = await import('@/lib/kirvuspay.server');
 if (!secret || !key || key !== await k.kirvuspayWebhookKey(secret)) return new Response('Unauthorized',{status:401});
 const raw = await request.json().catch(()=>null) as Record<string, any> | null;
 console.log('KirvusPay webhook received');
 const cands = [raw, raw?.['data'], raw?.['transaction'], raw?.['data']?.transaction, raw?.['payment']].filter((x) => x && typeof x === 'object');
 const ids = [...new Set(cands.flatMap((c: any) => [c.transactionId, c.transaction_id, c.id]).filter((x) => typeof x === 'string' && x.length > 5))] as string[];
 if (!ids.length) return new Response('ignored');
 const {supabaseAdmin} = await import('@/integrations/supabase/client.server');
 const {data:order} = await supabaseAdmin.from('payment_orders').select('id,status,amount,provider_id,gateway').eq('gateway','kirvuspay').in('provider_id', ids).maybeSingle();
 if (!order?.provider_id) return new Response('ignored');
 try {
  // The URL key proves the sender; reading the payload first avoids a status query that KirvusPay counts as polling.
  let verified: string | null = k.kirvuspayWebhookStatus(raw, order.provider_id, order.amount);
  if (!verified) { try { verified = await k.fetchKirvuspayStatus(secret, order.provider_id, order.amount, 8000); } catch { verified = null; } }
  if (!verified) return new Response('ignored');
  const { persistVerifiedStatus } = await import('@/lib/payment-status.server');
  const status = await persistVerifiedStatus(order, verified);
  if (status === 'approved') { const {reportPaidOrder} = await import('@/lib/tiktok-events.server'); await reportPaidOrder(order.id).catch(()=>{}); await import('@/lib/tiktok-events.server').then(m=>m.catchUpPaidOrders()).catch(()=>{}); }
  return new Response('ok');
 } catch (error) { console.error('KirvusPay notification failed', { orderId: order.id, reason: error instanceof Error ? error.name : 'unknown' }); return new Response('Retry later',{status:503}); }
}
