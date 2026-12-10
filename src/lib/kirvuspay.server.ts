import { z } from 'zod';
import { SITE_ORIGIN } from '@/lib/site-origin';
import { hashToken } from '@/lib/checkout-rules';

export const KIRVUSPAY_API = 'https://app.kirvuspay.com.br/api/v1';
const created = z.object({ transactionId: z.string().min(1), status: z.string(), pix: z.object({ code: z.string().min(10), expiresAt: z.string().nullish() }) });
const transaction = z.object({ id: z.string(), amount: z.number(), status: z.string() });
const customerSchema = z.object({ name: z.string(), email: z.string(), document: z.string(), phone: z.string() });

/** The key is "public:secret"; both go in headers. */
const headers = (key: string) => {
  const i = key.indexOf(':');
  return { 'x-public-key': key.slice(0, i), 'x-secret-key': key.slice(i + 1) };
};

/** Secret query key for the single shared KirvusPay notification URL, derived from our own secret key. */
export const kirvuspayWebhookKey = (key: string) => hashToken(`kirvus-webhook:${key.slice(key.indexOf(':') + 1)}`);

/**
 * KirvusPay stores every distinct callbackUrl as a webhook (cap 20); the owner registered one account webhook,
 * so charges never send callbackUrl.
 */
export async function createKirvuspayCharge(key: string, c: { reference: string; amount: number; customer: unknown; postbackUrl: string }) {
  const customer = customerSchema.parse(c.customer);
  const amount = c.amount / 100;
  const callbackUrl = `${SITE_ORIGIN}/api/public/pixnerva/webhook?gw=kirvuspay&key=${await kirvuspayWebhookKey(key)}`;
  const send = (withCallback: boolean) => fetch(`${KIRVUSPAY_API}/gateway/pix/receive`, {
    method: 'POST', headers: { ...headers(key), 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(20000),
    body: JSON.stringify({ identifier: c.reference, amount, client: customer,
      products: [{ id: 'pedido', name: 'Pagamento de pedido', quantity: 1, price: amount }], ...(withCallback ? { callbackUrl } : {}) }),
  });
  // The account-level webhook registered by the owner notifies payments; never send per-charge callbacks.
  const r = await send(false);
  if (!r.ok) { const body = (await r.text().catch(() => '')).slice(0, 160); throw new Error(`Provider HTTP ${r.status}${body ? ` ${body}` : ''}`); }
  const s = created.parse(await r.json());
  if (s.status === 'FAILED') throw new Error('Provider rejected charge');
  const exp = s.pix.expiresAt && Date.parse(s.pix.expiresAt) > Date.now() ? new Date(s.pix.expiresAt).toISOString() : new Date(Date.now() + 3600_000).toISOString();
  return { providerId: s.transactionId, code: s.pix.code, image: null, expiresAt: exp };
}

export function kirvuspayVerifiedStatus(raw: unknown, providerId: string, amountCents: number) {
  const d = transaction.parse(raw);
  if (d.id !== providerId || Math.round(d.amount * 100) !== amountCents) throw new Error('Transaction mismatch');
  const s = d.status.toUpperCase();
  if (s === 'COMPLETED') return 'approved';
  if (s === 'PENDING') return 'pending';
  if (s.includes('REFUND')) return 'refunded';
  if (s.includes('CHARGEBACK') || s.includes('CHARGED_BACK')) return 'chargeback';
  return 'failed';
}

/** Reads a KirvusPay notification (shape varies: flat, .data or .transaction). Returns null when it doesn't match the order. */
export function kirvuspayWebhookStatus(raw: unknown, providerId: string, amountCents: number): string | null {
  if (!raw || typeof raw !== 'object' || !providerId) return null;
  const r = raw as Record<string, any>;
  const cands = [r, r['data'], r['transaction'], r['data']?.transaction, r['payment']].filter((x) => x && typeof x === 'object');
  for (const c of cands) {
    const tid = c.transactionId ?? c.transaction_id ?? c.id;
    const st = c.status ?? r['status'] ?? r['event'];
    if (tid !== providerId || typeof st !== 'string') continue;
    const amt = c.amount ?? c.value;
    if (typeof amt === 'number' && Math.round(amt * 100) !== amountCents && amt !== amountCents) return null;
    const s = st.toUpperCase();
    if (s.includes('COMPLETED') || s === 'PAID' || s.includes('APPROVED')) return 'approved';
    if (s.includes('REFUND')) return 'refunded';
    if (s.includes('CHARGEBACK') || s.includes('CHARGED_BACK')) return 'chargeback';
    if (s.includes('PENDING')) return 'pending';
    return null;
  }
  return null;
}

/** KirvusPay blocks the whole account's status reads for retryAfterSeconds; any read during the block extends it. */
export class KirvuspayBlocked extends Error {
  constructor(public retryAfterSeconds: number) { super('KirvusPay polling blocked'); }
}

/** Seconds between KirvusPay polling runs when not blocked. */
export const KIRVUS_POLL_GAP_S = 240;

export async function fetchKirvuspayStatus(key: string, providerId: string, amountCents: number, timeout: number) {
  const r = await fetch(`${KIRVUSPAY_API}/gateway/transactions?id=${encodeURIComponent(providerId)}`, { headers: headers(key), signal: AbortSignal.timeout(timeout) });
  if (r.status === 429) {
    const body = await r.json().catch(() => null) as { error?: { retryAfterSeconds?: number } } | null;
    throw new KirvuspayBlocked(Number(body?.error?.retryAfterSeconds) || 300);
  }
  const text = await r.text().catch(() => '');
  if (!r.ok) throw new Error(`Query failed HTTP ${r.status} ${text.slice(0, 120)}`);
  try {
    return kirvuspayVerifiedStatus(JSON.parse(text), providerId, amountCents);
  } catch (error) {
    throw new Error(`Status parse failed (${error instanceof Error ? error.message.slice(0, 60) : 'unknown'}): ${text.slice(0, 160)}`);
  }
}
