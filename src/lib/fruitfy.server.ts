import { z } from 'zod';

export const FRUITFY_API = 'https://api.fruitfy.io/api';
// FruitFy charges the registered checkout product with the server-derived order total.
export const FRUITFY_PRODUCT_ID = 'a35998e0-c001-4d59-a162-08813f337b89';
const customerSchema = z.object({ name: z.string(), email: z.string(), document: z.string(), phone: z.string() });
const created = z.object({ data: z.object({ order_id: z.string().min(1), amount: z.number().int(), pix: z.object({ code: z.string().min(10) }) }) });
const order = z.object({ data: z.object({ uuid: z.string(), total_gross_amount: z.number().int(), status: z.string() }) });

const headers = (key: string) => {
  const i = key.indexOf(':');
  return { Authorization: `Bearer ${key.slice(0, i)}`, 'Store-Id': key.slice(i + 1), Accept: 'application/json', 'Content-Type': 'application/json' };
};

// An empty charge request cannot create a payment; validation proves this route accepted authentication.
export async function probeFruitfy(key: string) {
  const response = await fetch(`${FRUITFY_API}/pix/charge`, {
    method: 'POST', headers: headers(key), body: '{}', signal: AbortSignal.timeout(15000),
  });
  if (response.status !== 422) return false;
  const parsed = z.object({ errors: z.object({ name: z.unknown(), email: z.unknown(), phone: z.unknown(), cpf: z.unknown(), items: z.unknown() }) }).safeParse(await response.json());
  return parsed.success && ['name', 'email', 'phone', 'cpf', 'items'].every(field => Object.hasOwn(parsed.data.errors, field));
}

export async function createFruitfyCharge(key: string, c: { amount: number; customer: unknown }) {
  const customer = customerSchema.parse(c.customer);
  const r = await fetch(`${FRUITFY_API}/pix/charge`, { method: 'POST', headers: headers(key), signal: AbortSignal.timeout(20000),
    body: JSON.stringify({ name: customer.name, email: customer.email, phone: customer.phone.replace(/\D/g, ''), cpf: customer.document.replace(/\D/g, ''), items: [{ id: FRUITFY_PRODUCT_ID, value: c.amount, quantity: 1 }] }) });
  if (!r.ok) { const body = (await r.text().catch(() => '')).slice(0, 160); throw new Error(`Provider HTTP ${r.status}${body ? ` ${body}` : ''}`); }
  const s = created.parse(await r.json()).data;
  if (s.amount !== c.amount) throw new Error('Amount mismatch');
  return { providerId: s.order_id, code: s.pix.code, image: null, expiresAt: new Date(Date.now() + 3600_000).toISOString() };
}

export function fruitfyVerifiedStatus(raw: unknown, providerId: string, amountCents: number) {
  const d = order.parse(raw).data;
  if (d.uuid !== providerId || d.total_gross_amount !== amountCents) throw new Error('Transaction mismatch');
  const s = d.status.toLowerCase();
  if (s === 'paid' || s === 'approved' || s === 'completed') return 'approved';
  if (s === 'waiting_payment' || s === 'pending' || s === 'processing') return 'pending';
  if (s.includes('refund')) return 'refunded';
  if (s.includes('chargeback')) return 'chargeback';
  return 'failed';
}

export async function fetchFruitfyStatus(key: string, providerId: string, amountCents: number, timeout: number) {
  const r = await fetch(`${FRUITFY_API}/order/${encodeURIComponent(providerId)}`, { headers: headers(key), signal: AbortSignal.timeout(timeout) });
  if (!r.ok) throw new Error('Query failed');
  return fruitfyVerifiedStatus(await r.json(), providerId, amountCents);
}
