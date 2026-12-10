import { z } from 'zod';
import { providerAmountSchema, verifiedStatus } from './checkout-rules';
import { createFreepayCharge, fetchFreepayStatus } from './freepay.server';
import { createKirvuspayCharge, fetchKirvuspayStatus } from './kirvuspay.server';
import { createGoatpayCharge, fetchGoatpayStatus } from './goatpay.server';
import { createLulapayCharge, fetchLulapayStatus } from './lulapay.server';
import { createFruitfyCharge, fetchFruitfyStatus } from './fruitfy.server';
import { createRiccopayCharge, fetchRiccopayStatus } from './riccopay.server';
import { createElevypayCharge, fetchElevypayStatus } from './elevypay.server';

export type GatewayId = 'pixnerva' | 'flevopag' | 'sagacepay' | 'freepay' | 'kirvuspay' | 'goatpay' | 'lulapay' | 'riccopay' | 'fruitfy' | 'elevypay';
export const GATEWAYS: Record<GatewayId, { name: string; secret: string }> = {
  pixnerva: { name: 'PixNerva', secret: 'PIXNERVA_API_KEY' },
  flevopag: { name: 'FlevoPag', secret: 'FLEVOPAG_API_KEY' },
  sagacepay: { name: 'SagacePay', secret: 'SAGACEPAY_API_KEY' },
  freepay: { name: 'FreePay Brasil', secret: 'FREEPAY_SECRET_KEY' },
  kirvuspay: { name: 'KirvusPay', secret: 'KIRVUSPAY_SECRET_KEY' },
  goatpay: { name: 'GoatPayments', secret: 'GOATPAY_API_TOKEN' },
  lulapay: { name: 'LulaPay', secret: 'LULAPAY_API_TOKEN' },
  riccopay: { name: 'RiccoPay', secret: 'RICCOPAY_API_TOKEN' },
  fruitfy: { name: 'Fruitfy', secret: 'FRUITFY_API_TOKEN' },
  elevypay: { name: 'ElevyPay', secret: 'ELEVYPAY_SECRET_KEY' },
};
export const EXPIRATION_SECONDS = 3600;
const PIXNERVA = 'https://pixnerva.com.br/api';
const FLEVOPAG = 'https://pagamento-processador.org.ua/api/v1';
// SagacePay exposes the same /sales API shape as PixNerva.
const SALES_API: Partial<Record<GatewayId, string>> = { pixnerva: PIXNERVA, sagacepay: 'https://sagacepay.com/api' };

export const gatewayKey = (gateway: GatewayId) => {
  if (gateway === 'kirvuspay') {
    const pub = process.env['KIRVUSPAY_PUBLIC_KEY']?.trim(); const sec = process.env['KIRVUSPAY_SECRET_KEY']?.trim();
    return pub && sec ? `${pub}:${sec}` : undefined;
  }
  if (gateway === 'fruitfy') {
    const tok = process.env['FRUITFY_API_TOKEN']?.split(':')[0]?.trim(); const store = process.env['FRUITFY_STORE_ID']?.trim();
    return tok && store ? `${tok}:${store}` : undefined;
  }
  if (gateway === 'sagacepay') return process.env['SAGACEPAY_API_KEY']?.trim() || process.env['STRIPE_LIVE_API_KEY']?.trim();
  if (gateway !== 'freepay') return process.env[GATEWAYS[gateway].secret];
  const publicKey = process.env['FREEPAY_PUBLIC_KEY']?.trim();
  const secretKey = process.env['FREEPAY_SECRET_KEY']?.trim();
  return publicKey && secretKey ? btoa(`${publicKey}:${secretKey}`) : undefined;
};
export const asGateway = (value: unknown): GatewayId => (value === 'flevopag' || value === 'sagacepay' || value === 'freepay' || value === 'kirvuspay' || value === 'goatpay' || value === 'lulapay' || value === 'riccopay' || value === 'fruitfy' || value === 'elevypay' ? value : 'pixnerva');

export async function activeGateway(): Promise<GatewayId> {
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const { data } = await supabaseAdmin.from('payment_settings').select('active_gateway').eq('id', 1).maybeSingle();
  return asGateway(data?.active_gateway);
}

type Charge = { reference: string; idempotencyKey: string; amount: number; customer: unknown; address: unknown; postbackUrl: string };
export type CreatedCharge = { providerId: string; code: string; image: string | null; expiresAt: string };

const pixnervaSale = z.object({ id: z.string(), amount: providerAmountSchema, pixCode: z.string().min(10), pixQrCode: z.string().min(10) });
const flevoCreated = z.object({ qr_code: z.string().min(10), qr_code_base64: z.string().nullish(), amount: z.coerce.number().int(), expires_at: z.string().nullish() });
const flevoStatus = z.object({ external_id: z.string(), amount: z.coerce.number().int(), status: z.enum(['pending', 'approved', 'processing', 'under_review', 'failed', 'refunded', 'chargeback']) });

// Provider times are Brasília local time without an offset; fall back to our own window.
const flevoExpiry = (raw?: string | null) => {
  const parsed = raw ? Date.parse(`${raw.replace(' ', 'T')}-03:00`) : NaN;
  return new Date(Number.isFinite(parsed) && parsed > Date.now() ? parsed : Date.now() + EXPIRATION_SECONDS * 1000).toISOString();
};

/** Creates a Pix charge. Product names are never sent; the description is generic. */
export async function createCharge(gateway: GatewayId, key: string, c: Charge): Promise<CreatedCharge> {
  if (gateway === 'elevypay') return createElevypayCharge(key, c);
  if (gateway === 'freepay') return createFreepayCharge(key, c);
  if (gateway === 'kirvuspay') return createKirvuspayCharge(key, c);
  if (gateway === 'goatpay') return createGoatpayCharge(key, c);
  if (gateway === 'lulapay') return createLulapayCharge(key, c);
  if (gateway === 'riccopay') return createRiccopayCharge(key, c);
  if (gateway === 'fruitfy') return createFruitfyCharge(key, c);
  if (gateway !== 'flevopag') {
    const r = await fetch(`${SALES_API[gateway]}/sales`, { method: 'POST', headers: { 'x-api-key': key, 'Content-Type': 'application/json', 'idempotency-key': c.idempotencyKey }, signal: AbortSignal.timeout(20000),
      body: JSON.stringify({ amount: c.amount / 100, description: 'Pagamento de pedido', customer: c.customer, expirationInSeconds: EXPIRATION_SECONDS, externalId: c.reference, postbackUrl: c.postbackUrl }) });
    if (!r.ok) { const body = (await r.text().catch(() => '')).slice(0, 160); throw new Error(`Provider HTTP ${r.status}${body ? ` ${body}` : ''}`); }
    const s = pixnervaSale.parse(await r.json());
    if (Math.round(s.amount * 100) !== c.amount) throw new Error('Amount mismatch');
    return { providerId: s.id, code: s.pixCode, image: s.pixQrCode, expiresAt: new Date(Date.now() + EXPIRATION_SECONDS * 1000).toISOString() };
  }
  // A 429 means the provider rejected the request before creating a charge, so a short retry cannot duplicate it.
  const send = () => fetch(`${FLEVOPAG}/transaction`, { method: 'POST', headers: { 'X-API-Key': key, 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(20000),
    body: JSON.stringify({ amount: c.amount, description: 'Pagamento de pedido', reference: c.reference, postback_url: c.postbackUrl, source: 'api_externa', customer: c.customer, address: c.address }) });
  let r = await send();
  // FlevoPag intermittently answers 400/5xx for valid data (same data succeeds seconds later); retry quickly.
  for (const wait of [800, 1500, 2500]) { if (r.ok || !(r.status === 429 || r.status === 400 || r.status >= 500)) break; await new Promise(res => setTimeout(res, wait)); r = await send(); }
  if (!r.ok) { const body = (await r.text().catch(() => '')).slice(0, 160); throw new Error(`Provider HTTP ${r.status}${body ? ` ${body}` : ''}`); }
  const s = flevoCreated.parse(await r.json());
  if (s.amount !== c.amount) throw new Error('Amount mismatch');
  return { providerId: c.reference, code: s.qr_code, image: s.qr_code_base64 || null, expiresAt: flevoExpiry(s.expires_at) };
}

/** FlevoPag lists by our reference; returns null when no charge exists yet. */
async function flevoLookup(key: string, reference: string) {
  const r = await fetch(`${FLEVOPAG}/query?action=list_transactions&external_id=${encodeURIComponent(reference)}`, { headers: { 'X-API-Key': key }, signal: AbortSignal.timeout(15000) });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error('Query failed');
  const list = z.array(z.unknown()).parse(await r.json());
  const matches = list.flatMap(item => { const p = flevoStatus.safeParse(item); return p.success && p.data.external_id === reference ? [p.data] : []; });
  return matches[0] ?? null;
}

export function flevoVerifiedStatus(raw: unknown, reference: string, amountCents: number) {
  const data = flevoStatus.parse(raw);
  if (data.external_id !== reference || data.amount !== amountCents) throw new Error('Transaction mismatch');
  return data.status;
}

export async function chargeExists(gateway: GatewayId, key: string, reference: string) {
  return gateway === 'flevopag' ? !!(await flevoLookup(key, reference)) : false;
}

/** Re-reads the charge with our key and returns the verified internal status. */
export async function fetchVerifiedStatus(gateway: GatewayId, key: string, providerId: string, amountCents: number, timeout = 15000) {
  if (gateway === 'elevypay') return fetchElevypayStatus(key, providerId, amountCents, timeout);
  if (gateway === 'freepay') return fetchFreepayStatus(key, providerId, amountCents, timeout);
  if (gateway === 'kirvuspay') return fetchKirvuspayStatus(key, providerId, amountCents, timeout);
  if (gateway === 'goatpay') return fetchGoatpayStatus(key, providerId, amountCents, timeout);
  if (gateway === 'lulapay') return fetchLulapayStatus(key, providerId, amountCents, timeout);
  if (gateway === 'riccopay') return fetchRiccopayStatus(key, providerId, amountCents, timeout);
  if (gateway === 'fruitfy') return fetchFruitfyStatus(key, providerId, amountCents, timeout);
  if (gateway !== 'flevopag') {
    const r = await fetch(`${SALES_API[gateway]}/sales/${encodeURIComponent(providerId)}`, { headers: { 'x-api-key': key }, signal: AbortSignal.timeout(timeout) });
    if (!r.ok) throw new Error('Query failed');
    return verifiedStatus(await r.json(), providerId, amountCents);
  }
  const found = await flevoLookup(key, providerId);
  if (!found) throw new Error('Charge not found');
  return flevoVerifiedStatus(found, providerId, amountCents);
}
