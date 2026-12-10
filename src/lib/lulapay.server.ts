import { z } from 'zod';

export const LULAPAY_API = 'https://lulapay.onrender.com/api/v1';
const customerSchema = z.object({ name: z.string(), email: z.string(), document: z.string(), phone: z.string() });
const charge = z.object({ id: z.string().min(1), status: z.string(), amount: z.coerce.number(), external_id: z.string().nullish() });
const created = charge.extend({ pix_code: z.string().min(10), expires_at: z.string().nullish() });
const toCents = (reais: number) => Math.round(reais * 100);

export async function createLulapayCharge(key: string, c: { reference: string; amount: number; customer: unknown; postbackUrl: string }) {
  const cu = customerSchema.parse(c.customer);
  const r = await fetch(`${LULAPAY_API}/cobranca.php`, {
    method: 'POST', headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', Accept: 'application/json' }, signal: AbortSignal.timeout(25000),
    // external_id makes a retry return the same charge instead of creating a second Pix.
    body: JSON.stringify({ amount: c.amount / 100, description: 'Pagamento de pedido', external_id: c.reference, payment_method: 'pix',
      customer_name: cu.name, customer_email: cu.email, customer_phone: cu.phone.replace(/\D/g, ''), customer_document: cu.document.replace(/\D/g, ''), webhook_url: c.postbackUrl }),
  });
  if (!r.ok) { const body = (await r.text().catch(() => '')).slice(0, 160); throw new Error(`Provider HTTP ${r.status}${body ? ` ${body}` : ''}`); }
  const s = created.parse(await r.json());
  if (toCents(s.amount) !== c.amount) throw new Error('Amount mismatch');
  const exp = s.expires_at ? Date.parse(s.expires_at) : NaN;
  return { providerId: s.id, code: s.pix_code, image: null, expiresAt: new Date(Number.isFinite(exp) ? exp : Date.now() + 1800_000).toISOString() };
}

export function lulapayVerifiedStatus(raw: unknown, providerId: string, amountCents: number) {
  const d = charge.parse(raw);
  if (d.id !== providerId || toCents(d.amount) !== amountCents) throw new Error('Transaction mismatch');
  const s = d.status.toLowerCase();
  if (s === 'paid') return 'approved';
  if (s === 'pending') return 'pending';
  if (s === 'refunded') return 'refunded';
  return 'failed';
}

export async function fetchLulapayStatus(key: string, providerId: string, amountCents: number, timeout: number) {
  const r = await fetch(`${LULAPAY_API}/cobranca.php?id=${encodeURIComponent(providerId)}`, { headers: { Authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(timeout) });
  if (!r.ok) throw new Error('Query failed');
  return lulapayVerifiedStatus(await r.json(), providerId, amountCents);
}
