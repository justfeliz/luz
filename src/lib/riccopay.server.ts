import { z } from 'zod';

export const RICCOPAY_API = 'https://adquirente.riccopay.app/api/v1';
// RiccoPay answers 403 to requests without a User-Agent (Workers send none by default).
const UA = 'CasaCompletaStore/1.0 (+https://luzevela.com)';
const chargeSchema = z.object({ id: z.string().min(1), amount: z.number().int(), status: z.enum(['pending', 'paid', 'canceled']), external_id: z.string().nullish() });
const createdSchema = chargeSchema.extend({ pix_code: z.string().nullish(), gateway_error: z.unknown().nullish() });

export async function createRiccopayCharge(key: string, c: { reference: string; amount: number; customer: unknown }) {
  const customer = z.object({ name: z.string().min(1), document: z.string().min(1) }).parse(c.customer);
  const r = await fetch(`${RICCOPAY_API}/charges`, {
    method: 'POST', headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', Accept: 'application/json', 'User-Agent': UA }, signal: AbortSignal.timeout(25000),
    body: JSON.stringify({ amount: c.amount, payer_name: customer.name, payer_document: customer.document.replace(/\D/g, ''), external_id: c.reference, description: 'Pagamento de pedido', payment_method: 'pix' }),
  });
  if (!r.ok) throw new Error(`RiccoPay HTTP ${r.status}`);
  const d = createdSchema.parse(await r.json());
  if (r.status !== 201 || !d.pix_code || d.pix_code.length < 10 || d.gateway_error != null) throw new Error('RiccoPay não emitiu o Pix; confira gateway_error no painel do provedor.');
  if (d.amount !== c.amount || d.external_id !== c.reference) throw new Error('Transaction mismatch');
  return { providerId: d.id, code: d.pix_code, image: null, expiresAt: new Date(Date.now() + 3600_000).toISOString() };
}

export function riccopayVerifiedStatus(raw: unknown, providerId: string, amount: number) {
  const d = chargeSchema.parse(raw);
  if (d.id !== providerId || d.amount !== amount) throw new Error('Transaction mismatch');
  return d.status === 'paid' ? 'approved' : d.status === 'pending' ? 'pending' : 'failed';
}

export async function fetchRiccopayStatus(key: string, providerId: string, amount: number, timeout: number) {
  const r = await fetch(`${RICCOPAY_API}/charges/${encodeURIComponent(providerId)}`, { headers: { Authorization: `Bearer ${key}`, Accept: 'application/json', 'User-Agent': UA }, signal: AbortSignal.timeout(timeout) });
  if (!r.ok) throw new Error(`RiccoPay query HTTP ${r.status}`);
  return riccopayVerifiedStatus(await r.json(), providerId, amount);
}

export async function verifyRiccopaySignature(secret: string, header: string | null, rawBody: string, now = Date.now()) {
  if (!header) return false;
  const parts = new Map(header.split(',').map(p => { const i = p.indexOf('='); return [p.slice(0, i).trim(), p.slice(i + 1).trim()]; }));
  const timestamp = Number(parts.get('t')); const received = parts.get('v1');
  if (!Number.isInteger(timestamp) || !received || !/^[a-f0-9]{64}$/i.test(received) || Math.abs(Math.floor(now / 1000) - timestamp) > 300) return false;
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']);
  const bytes = Uint8Array.from(received.match(/../g) ?? [], h => parseInt(h, 16));
  return crypto.subtle.verify('HMAC', key, bytes, encoder.encode(`${timestamp}.${rawBody}`));
}