import { useEffect, useRef, useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { ArrowLeft, Check, Clock, Copy, MapPin, RefreshCw, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { createPix, checkPix, reportGeneratedPix } from '@/lib/pixnerva.functions';
import { orderSchema, shippingOptions, unitPrice, totalCents, type CheckoutAddon, type ExtraHelmet, type ShippingChoice } from '@/lib/checkout-rules';
import { STORE_NAME, storeAvatar } from '@/lib/store-brand';
import { addonImage } from '@/lib/addon-catalog';
import { orderProduct } from '@/lib/order-product';
import { productImage, helmetImageFor } from '@/lib/product-images';
import type { CheckoutDetails } from '@/components/checkout-address';
import { Link, useNavigate } from '@tanstack/react-router';
import { track, setLeadPage } from '@/lib/lead-tracker';
import { ttEvent, ttIdentify } from '@/lib/tiktok-pixel';
import { PURCHASE_EVENT, paidEventId } from '@/lib/tiktok-diagnostic';
import { CustomerOrderSummary } from '@/components/customer-order-summary';
import { OrderThankYou } from '@/components/order-thank-you';
import { PixReceipt } from '@/components/pix-receipt';
import { leadId as trackerLeadId, leadSecret as trackerLeadSecret } from '@/lib/lead-tracker';
import { useVisibleClock } from '@/hooks/use-visible-clock';
import { captureUtmifyTracking } from '@/lib/utmify-tracking';
const currentLeadSecret = () => { try { return trackerLeadSecret(); } catch { return undefined; } };
const currentLeadId = () => { try { const id = trackerLeadId(); return /^[0-9a-f-]{36}$/i.test(id) ? id : undefined; } catch { return undefined; } };

type Props = {option:string;quantity:number;shipping:ShippingChoice; addons?:CheckoutAddon[]; extraHelmets?:ExtraHelmet[]; details:CheckoutDetails; onClose:()=>void};
export function PixPayment({option,quantity,shipping,addons=[],extraHelmets=[],details,onClose}:Props) {
 const create = useServerFn(createPix); const check = useServerFn(checkPix);
 const reportGenerated = useServerFn(reportGeneratedPix);
 const navigate = useNavigate();
 const product = orderProduct(option);
 const variant = !product.id ? option : product.id === 'jacket' ? option.split(' · ')[1] : product.id === 'arvore-natal-kit' ? option.split(' · ').slice(1).join(' · ') : '';
 const optionText = [variant, `x${quantity}`, shippingOptions.find(o => o.id === shipping)?.label].filter(Boolean).join(' · ');
 const buyer = details.customer; const address = details.address;
 const [view,setView] = useState<'code'|'order'>('code');
 const [expired,setExpired] = useState(false);
 const started = useRef(false);
 const [access,setAccess] = useState<{id:string;token:string}|null>(null);
 const [order,setOrder] = useState<{id:string;status:string;code:string|null;image:string|null;expiresAt:string|null;amount:number}|null>(null);
 const [busy,setBusy] = useState(false); const [error,setError] = useState(''); const [copied,setCopied] = useState(false);
 const [verifiedPaid,setVerifiedPaid] = useState(false);
 // Some gateways return only the copy-and-paste code; draw the QR locally from that same official code.
 const [qrImage,setQrImage] = useState<string|null>(null);
 useEffect(()=>{
  if(!order?.code) {setQrImage(null); return;}
  let alive = true;
  const code = order.code;
  void import('qrcode').then(m=>m.toDataURL(code, {margin:1, width:380, errorCorrectionLevel:'M'})).then(url=>{if(alive) setQrImage(url);}).catch(()=>{});
  return ()=>{alive=false;};
 },[order?.code, order?.image]);
 useEffect(()=>{
  if(started.current) return;
  started.current = true;
  void import('qrcode');
  const saved = sessionStorage.getItem('maxforca-pix');
  if(saved) {try {const parsed = JSON.parse(saved); if(orderSchema.pick({id:true,token:true}).safeParse(parsed.access).success && typeof parsed.order?.code === 'string' && parsed.order.amount === totalCents(quantity,shipping,addons,option,extraHelmets) && (!parsed.order.expiresAt || Date.parse(parsed.order.expiresAt) > Date.now()) && JSON.stringify(parsed.addons ?? []) === JSON.stringify(addons) && JSON.stringify(parsed.extraHelmets ?? []) === JSON.stringify(extraHelmets) && parsed.option === option && parsed.quantity === quantity && parsed.shipping === shipping && JSON.stringify(parsed.customer) === JSON.stringify(buyer) && JSON.stringify(parsed.address) === JSON.stringify(address)) {setAccess(parsed.access);setOrder({...parsed.order,status:'pending'});return;}} catch {sessionStorage.removeItem('maxforca-pix');}}
  void submit();
 },[]);
 useEffect(() => {
  const deadline = order?.expiresAt ? Date.parse(order.expiresAt) : NaN;
  setExpired(Number.isFinite(deadline) && deadline <= Date.now());
  if (!Number.isFinite(deadline) || deadline <= Date.now()) return;
  const timer = window.setTimeout(() => setExpired(true), Math.min(deadline - Date.now(), 2147483647));
  return () => window.clearTimeout(timer);
 }, [order?.expiresAt]);
 async function verify() {
  if(!access) return;
  setBusy(true);setError('');
  try {const result = await check({data:access}); if(result.error) setError(result.error); if(result.status) {setVerifiedPaid(result.status === 'approved');setOrder(prev=>prev?{...prev,status:result.status,amount:result.amount ?? prev.amount}:prev);}} catch {setError('Consulta indisponível. Tente novamente.');} finally {setBusy(false);}
 }
 async function submit() {
  setError('');
  const fresh = () => ({id:crypto.randomUUID(), token:Array.from(crypto.getRandomValues(new Uint8Array(32))).map(b=>b.toString(16).padStart(2,'0')).join('')});
  let capability = access ?? fresh();
  const build = () => orderSchema.safeParse({...capability,option,quantity,shipping,addons,extraHelmets,customer:buyer,address,leadId:currentLeadId(),leadSecret:currentLeadSecret(),trackingParameters:captureUtmifyTracking()});
  let parsed = build();
  if(!parsed.success) {setError('Confira os dados: telefone com DDD, CEP e UF válidos são obrigatórios.');return;}
  setAccess(capability);setBusy(true);
  // Never leave the customer on a failure: retry the same order, and if it got stuck, start a fresh one automatically.
  const begun = Date.now(); let capStart = Date.now();
  try {
   for(let attempt=0; attempt<14 && Date.now()-begun < 90_000; attempt++){
    let result: Awaited<ReturnType<typeof create>> | {retry:true};
    if (!parsed.success) {setError('Confira os dados do pedido.'); return;}
    try { result = await create({data:parsed.data}); } catch { result = {retry:true}; }
    if('order' in result && result.order) {
     void reportGenerated({data:capability}).catch(() => {});
     setOrder(result.order);track('pix',{order_id:capability.id,name:buyer.name});setLeadPage('Pix · Aguardando pagamento');ttIdentify(buyer);sessionStorage.setItem('maxforca-pix',JSON.stringify({access:capability,order:result.order,option,quantity,shipping,addons,extraHelmets,customer:buyer,address}));
     return;
    }
    if ('hold' in result && result.hold) {setError(result.error); return;}
    const restart = 'restart' in result && result.restart;
    const retry = 'retry' in result && result.retry;
    if(!restart && !retry) { setError(('error' in result && result.error) || 'Não foi possível gerar o Pix.'); setLeadPage('Pix · Falha ao gerar'); return; }
    if(restart || Date.now()-capStart > 30_000) { capability = fresh(); capStart = Date.now(); setAccess(capability); parsed = build(); }
    await new Promise(r=>setTimeout(r, Math.min(1500+attempt*500, 4000)));
   }
   setError('Não foi possível gerar o Pix agora. Toque em tentar novamente.'); setLeadPage('Pix · Falha ao gerar');
  } finally {setBusy(false);}
 }
 const paid = verifiedPaid && order?.status === 'approved';
 const paidSent = useRef(false);
 useEffect(()=>{ if(paid && order && !paidSent.current && !sessionStorage.getItem(`tt-paid-${order.id}`)) {paidSent.current=true;sessionStorage.setItem(`tt-paid-${order.id}`,'1');ttEvent(PURCHASE_EVENT,{value:order.amount/100,quantity,productOption:option,eventId:paidEventId(order.id)});} },[paid,order,quantity]);
 const terminal = ['failed','refunded','chargeback'].includes(order?.status ?? '');
 useEffect(() => { if (terminal) setLeadPage('Pix · Falha no pagamento'); }, [terminal]);
 useEffect(() => {
  if (!access || !order || paid || terminal) return;
  let cancelled = false;
  let checking = false;
  const refresh = async () => {
   if (cancelled || checking) return;
   checking = true;
   try {
    const result = await check({ data: access });
    if (!cancelled && result.status) { setVerifiedPaid(result.status === 'approved');setOrder(previous => !previous || (previous.status === result.status && previous.amount === (result.amount ?? previous.amount)) ? previous : { ...previous, status: result.status, amount:result.amount ?? previous.amount }); }
   } catch { /* Manual verification remains available on connection failure. */ }
   finally { checking = false; }
  };
  const timer = window.setInterval(() => void refresh(), 3000);
  const onVisible = () => { if (document.visibilityState === 'visible') void refresh(); };
  document.addEventListener('visibilitychange', onVisible);
  return () => { cancelled = true; window.clearInterval(timer); document.removeEventListener('visibilitychange', onVisible); };
 }, [access, order?.id, paid, terminal, check]);
 useEffect(() => {
  if (paid) {
   setLeadPage('Pedido · Pagamento confirmado');
   const screen = document.querySelector('.pix-payment-screen');
   if (screen) screen.scrollTop = 0;
  }
 }, [paid]);
 // Hand the confirmed order to the dedicated thank-you page: the URL never carries personal data or the payment capability.
 useEffect(() => {
  if (!paid || !order || !access) return;
  try { sessionStorage.setItem('maxforca-pix', JSON.stringify({ access, order: { ...order, status: 'approved' }, option, quantity, shipping, addons, extraHelmets, customer: buyer, address })); } catch { /* ignora */ }
  const timer = window.setTimeout(() => void navigate({ to: '/obrigado', replace: true }), 1200);
  return () => window.clearTimeout(timer);
 }, [paid, order?.id, access]);
 const money = (amount:number) => (amount/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
 const deadline = order?.expiresAt ? Date.parse(order.expiresAt) : NaN;
 async function copy(value:string) {try {await navigator.clipboard.writeText(value);setCopied(true);} catch {setError('Selecione o código e copie manualmente.');}}
 if (paid && order) return <OrderThankYou orderId={order.id} amount={order.amount} option={option} quantity={quantity} shipping={shipping} addons={addons} extraHelmets={extraHelmets} details={details} />;
 return <div className="pix-payment-screen fixed inset-0 z-50 overflow-y-auto bg-background text-foreground"><div className={`mx-auto flex min-h-screen max-w-[508px] flex-col bg-background sm:max-w-[440px] sm:border-x ${view==='order'?'pb-28':'pb-[max(24px,env(safe-area-inset-bottom))]'}`}>
  <header className="sticky top-0 z-10 grid h-14 grid-cols-[44px_minmax(0,1fr)_44px] items-center border-b bg-background px-2"><Button variant="ghost" size="icon" aria-label="Voltar" onClick={()=>view==='order'?setView('code'):onClose()}><ArrowLeft /></Button><h1 className="text-center text-[16px] font-semibold">{view==='order'?'Detalhes do pedido':'Código do pagamento'}</h1></header>
  <section className="pix-payment-aura grid grid-cols-[minmax(0,1fr)_46px] items-start gap-3 px-[18px] pb-6 pt-4"><div className="min-w-0"><h2 className="text-[20px] font-extrabold leading-tight">{paid?'Pagamento confirmado':terminal?'Pagamento indisponível':expired?'Prazo de pagamento encerrado':'Aguardando o pagamento'}</h2>{order && <p className="mt-1 text-[24px] font-extrabold">{money(order.amount)}</p>}{Number.isFinite(deadline) && !paid && <PixCountdown deadline={deadline} />}{Number.isFinite(deadline) && <p className="mt-1 text-xs text-muted-foreground">Prazo {new Date(deadline).toLocaleString('pt-BR')}</p>}</div><div className="pix-clock-badge grid h-[46px] w-[46px] shrink-0 place-items-center rounded-full">{paid?<Check className="h-6 w-6"/>:<Clock className="h-6 w-6"/>}</div></section>
  {!order ? <div className="px-4 py-8">{busy ? <PixLoading/> : <p role="status" className="text-center text-muted-foreground">Não foi possível gerar o Pix.</p>}{!busy && <Button variant="shop" onClick={()=>void submit()} className="mt-5 h-12 w-full"><RefreshCw />Tentar novamente</Button>}</div> : view==='code' ? <>
   <section className="pix-code-card relative z-[1] mx-4 -mt-2.5 mb-4 rounded-xl border border-border/40 px-4 py-[18px]">
    {paid ? <p className="text-tt-green">Seu pagamento foi confirmado.</p> : terminal ? <p className="text-destructive">{order.status==='refunded'?'Pagamento reembolsado.':order.status==='chargeback'?'Pagamento contestado.':'Cobrança indisponível.'}</p> : <>
     <div className="flex flex-wrap items-center justify-between gap-2"><div className="pix-brand-pill inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[13px] font-bold"><ShieldCheck className="h-4 w-4 shrink-0 text-pix"/>Pix Copia e Cola & QR Code</div><span className="pix-official-pill inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold"><Check className="h-3 w-3"/>Código oficial</span></div>
     {qrImage && <div className="mx-auto my-4 w-fit max-w-full rounded-xl border bg-background p-3"><img src={qrImage} alt="QR Code Pix da cobrança" width={190} height={190} className="h-[190px] w-[190px] max-w-full object-contain"/></div>}
     <label className="mt-4 block text-xs font-semibold">Código Pix Copia e Cola<textarea aria-label="Código Pix Copia e Cola" readOnly value={order.code??''} className="pix-code-field mt-1 h-16 w-full resize-none break-all rounded-lg border border-dashed border-input px-3 py-2.5 font-mono text-xs font-normal leading-snug" /></label>
     <Button variant="shop" className="pix-copy-button mt-4 h-12 w-full rounded-lg text-[15px] font-bold" disabled={expired || !order.code} onClick={()=>void copy(order.code??'')}><Copy />{copied?'Código copiado':'Copiar código Pix'}</Button>
    </>}
    <Button variant="outline" disabled={busy} className="mt-4 h-12 w-full" onClick={verify}><RefreshCw className={busy?'animate-spin':''}/>{busy?'Consultando…':'Verificar pagamento'}</Button>
   </section>
   {access && <PixReceipt access={access}/>}
   <CustomerOrderSummary amount={order.amount} option={option} quantity={quantity} shipping={shipping} addons={addons} extraHelmets={extraHelmets} details={details} />
   <Button variant="secondary" className="mx-4 mt-2 h-12 w-[calc(100%-2rem)] shrink-0 font-bold" onClick={()=>setView('order')}>Ver pedido</Button>
  </> : <>
   <section className="border-b px-4 py-5"><div className="flex justify-between font-bold"><span>Total</span><span>{money(order.amount)}</span></div><p className="my-3 text-sm text-pix">PIX</p><div className="flex items-start gap-2"><MapPin className="mt-1 h-4 w-4 shrink-0 text-muted-foreground"/><div className="min-w-0 text-[13px]"><b>{buyer.name} · {buyer.phone}</b><p className="mt-1 break-all text-muted-foreground">{buyer.email}</p><p className="mt-2 text-muted-foreground">{address.street}, {address.number}{address.complement?`, ${address.complement}`:''} · {address.neighborhood}, {address.city}/{address.state} · CEP {address.zipcode}</p></div></div></section>
   <section className="px-4 py-5"><div className="flex items-center justify-between gap-3 text-[13px]"><span className="flex items-center gap-2"><img src={storeAvatar} alt={STORE_NAME} width={512} height={512} loading="lazy" className="h-6 w-6 rounded-full object-cover" /><b>{STORE_NAME}</b></span><Button variant="link" asChild size="unstyled"><Link to="/">Navegar pela loja</Link></Button></div><div className="mt-5 flex gap-3"><img src={product.id ? addonImage[product.id] : helmetImageFor(option) ?? productImage} alt={option} className="h-20 w-20 shrink-0 object-contain"/><div className="min-w-0 text-[13px]"><b>{product.name}</b><p className="mt-1 text-muted-foreground">{optionText}</p><p className="mt-2 font-bold">{money(Math.round(product.price*100))}</p></div></div><div className="mt-5 border-t pt-4"><span className="text-[12px] text-muted-foreground">Número do pedido</span><Button variant="unstyled" size="unstyled" className="mt-2 flex w-full items-center gap-2 text-left text-[12px]" onClick={()=>void copy(order.id)}><span className="min-w-0 flex-1 break-all">{order.id}</span><Copy className="h-4 w-4 shrink-0"/></Button></div><div className="mt-5 flex justify-between border-t pt-4 text-sm font-bold"><span>PIX</span><span className="text-tt">Total: {money(order.amount)}</span></div><p className="mt-1 text-right text-[11px] text-muted-foreground">Impostos inclusos</p></section>
   <div className="bg-tt-pink px-4 py-4 text-[13px] font-semibold text-tt">Devoluções gratuitas para sua conveniência</div>
   <footer className="fixed inset-x-0 bottom-0 border-t bg-background px-4 pb-[max(16px,env(safe-area-inset-bottom))] pt-3"><div className="mx-auto grid max-w-[476px] grid-cols-2 gap-3 sm:max-w-[388px]"><Button variant="outline" className="h-12" disabled={busy} onClick={verify}>Verificar pagamento</Button><Button variant="shop" className="h-12" onClick={()=>setView('code')}>Visualizar código</Button></div></footer>
  </>}
  {error && <p role="alert" className="px-4 py-4 text-sm text-destructive">{error}</p>}
 </div></div>;
}

function PixCountdown({ deadline }: { deadline: number }) {
 const now = useVisibleClock();
 const remaining = Math.max(0, Math.floor((deadline - now) / 1000));
 const pad = (n: number) => String(n).padStart(2, '0');
 const countdown = remaining >= 3600 ? `${Math.floor(remaining / 3600)}h ${pad(Math.floor(remaining % 3600 / 60))}min` : `${pad(Math.floor(remaining / 60))}:${pad(remaining % 60)}`;
 return <p className="mt-2 flex flex-wrap items-center gap-1.5 text-[13px]">Vence em <b className="pix-timer-badge inline-flex items-center gap-1 rounded px-2 py-1 text-xs tabular-nums"><Clock className="h-3 w-3"/>{countdown}</b></p>;
}

function PixLoading() {
 return <div role="status" aria-live="polite" className="flex flex-col items-center py-16 text-center">
  <span className="h-12 w-12 animate-spin rounded-full border-4 border-muted border-t-pix" />
  <p className="mt-5 text-[16px] font-bold">Gerando seu Pix</p>
  <p className="mt-1 text-[13px] text-muted-foreground">Aguarde, não feche esta tela.</p>
 </div>;
}
