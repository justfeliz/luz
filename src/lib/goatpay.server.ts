import { z } from 'zod';

export const GOATPAY_API = 'https://api.goatpayments.com.br/api/public/v1';
const customerSchema = z.object({ name: z.string(), email: z.string(), document: z.string(), phone: z.string() });
const transaction = z.object({ hash: z.string().min(1), amount: z.number().int(), payment_status: z.string() });
const created = transaction.extend({ pix: z.object({ pix_qr_code: z.string().min(10) }) });
const products = z.object({ data: z.array(z.object({ hash: z.string(), title: z.string(), offers: z.array(z.object({ hash: z.string(), status: z.number() })).default([]) })) });

// GoatPay requires an offer and product registered in the account; the order amount still overrides the offer price.
let catalog: { product: string; offer: string } | null = null;
async function goatCatalog(key: string) {
  if (catalog) return catalog;
  const r = await fetch(`${GOATPAY_API}/products?api_token=${encodeURIComponent(key)}`, { signal: AbortSignal.timeout(10000) });
  if (!r.ok) throw new Error(`Provider HTTP ${r.status}`);
  const list = products.parse(await r.json()).data.filter((p) => p.offers.some((o) => o.status === 1));
  const p = list.find((x) => /capacete/i.test(x.title)) ?? list[0];
  if (!p) throw new Error('GoatPay account has no active offer');
  catalog = { product: p.hash, offer: p.offers.find((o) => o.status === 1)!.hash };
  return catalog;
}

export async function createGoatpayCharge(key: string, c: { reference: string; amount: number; customer: unknown; postbackUrl: string }) {
  const customer = customerSchema.parse(c.customer);
  const { product, offer } = await goatCatalog(key);
  const r = await fetch(`${GOATPAY_API}/transactions?api_token=${encodeURIComponent(key)}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, signal: AbortSignal.timeout(20000),
    body: JSON.stringify({ amount: c.amount, offer_hash: offer, payment_method: 'pix', installments: 1, expire_in_days: 1, transaction_origin: 'api', postback_url: c.postbackUrl,
      customer: { name: customer.name, email: customer.email, phone_number: customer.phone, document: customer.document },
      cart: [{ product_hash: product, title: 'Pagamento de pedido', price: c.amount, quantity: 1, operation_type: 1, tangible: false }] }),
  });
  if (!r.ok) { const body = (await r.text().catch(() => '')).slice(0, 160); throw new Error(`Provider HTTP ${r.status}${body ? ` ${body}` : ''}`); }
  const s = created.parse(await r.json());
  if (s.amount !== c.amount) throw new Error('Amount mismatch');
  return { providerId: s.hash, code: s.pix.pix_qr_code, image: null, expiresAt: new Date(Date.now() + 3600_000).toISOString() };
}

export function goatpayVerifiedStatus(raw: unknown, providerId: string, amountCents: number) {
  const d = transaction.parse(raw);
  if (d.hash !== providerId || d.amount !== amountCents) throw new Error('Transaction mismatch');
  const s = d.payment_status.toLowerCase();
  if (s === 'paid' || s === 'approved') return 'approved';
  if (s === 'waiting_payment' || s === 'pending' || s === 'processing') return 'pending';
  if (s.includes('refund')) return 'refunded';
  if (s.includes('chargeback')) return 'chargeback';
  return 'failed';
}

export async function fetchGoatpayStatus(key: string, providerId: string, amountCents: number, timeout: number) {
  const r = await fetch(`${GOATPAY_API}/transactions/${encodeURIComponent(providerId)}?api_token=${encodeURIComponent(key)}`, { signal: AbortSignal.timeout(timeout) });
  if (!r.ok) throw new Error('Query failed');
  return goatpayVerifiedStatus(await r.json(), providerId, amountCents);
}
