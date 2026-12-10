import { z } from 'zod';

export const FREEPAY_API = 'https://api.freepaybrasil.com/v1';
const transaction = z.object({
  id: z.string().min(1), amount: z.number().int().nonnegative(), payment_method: z.literal('pix'),
  status: z.enum(['PENDING', 'PAID', 'REFUNDED', 'FAILED', 'REFUSED', 'CHARGEBACK', 'PRECHARGEBACK', 'EXPIRED', 'ERROR']),
});
const created = z.object({ success: z.literal(true), data: transaction.extend({
  pix: z.object({ qr_code: z.string().min(10), expiration_date: z.string().datetime({ offset: true }) }),
}) });
const customerSchema = z.object({ name: z.string(), email: z.string(), document: z.string(), phone: z.string() });

export async function createFreepayCharge(key: string, c: { reference: string; idempotencyKey: string; amount: number; customer: unknown; postbackUrl: string }) {
  const customer = customerSchema.parse(c.customer);
  const r = await fetch(`${FREEPAY_API}/payment-transaction/create`, {
    method: 'POST', headers: { Authorization: `Basic ${key}`, 'Content-Type': 'application/json', 'idempotency-key': c.idempotencyKey },
    signal: AbortSignal.timeout(20000),
    body: JSON.stringify({ payment_method: 'pix', amount: c.amount,
      customer: { ...customer, document: { type: 'cpf', number: customer.document }, phone: customer.phone.startsWith('55') && customer.phone.length === 13 ? customer.phone : `55${customer.phone}` },
      items: [{ title: 'Pagamento de pedido', unit_price: c.amount, quantity: 1, tangible: true, external_ref: c.reference }],
      pix: { expires_in_days: 1 }, postback_url: c.postbackUrl,
    }),
  });
  if (!r.ok) throw new Error(`Provider HTTP ${r.status}`);
  const { data } = created.parse(await r.json());
  if (data.amount !== c.amount) throw new Error('Amount mismatch');
  if (data.status !== 'PENDING' && data.status !== 'PAID') throw new Error('Provider rejected charge');
  if (Date.parse(data.pix.expiration_date) <= Date.now()) throw new Error('Expired provider charge');
  return { providerId: data.id, code: data.pix.qr_code, image: null, expiresAt: data.pix.expiration_date };
}

export function freepayVerifiedStatus(raw: unknown, providerId: string, amountCents: number) {
  const data = transaction.parse(raw);
  if (data.id !== providerId || data.amount !== amountCents) throw new Error('Transaction mismatch');
  const statuses = { PENDING: 'pending', PAID: 'approved', REFUNDED: 'refunded', FAILED: 'failed', REFUSED: 'failed', CHARGEBACK: 'chargeback', PRECHARGEBACK: 'under_review', EXPIRED: 'failed', ERROR: 'failed' };
  return statuses[data.status];
}

export async function fetchFreepayStatus(key: string, providerId: string, amountCents: number, timeout: number) {
  const r = await fetch(`${FREEPAY_API}/payment-transaction/info/${encodeURIComponent(providerId)}`, {
    headers: { Authorization: `Basic ${key}` }, signal: AbortSignal.timeout(timeout),
  });
  if (!r.ok) throw new Error('Query failed');
  return freepayVerifiedStatus(await r.json(), providerId, amountCents);
}