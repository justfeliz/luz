import { z } from 'zod';

const BASE = 'https://app.elevypay.com';
// Live API returns an obfuscated string id (e.g. "ELE3XTVOH7Z"); numeric ids are accepted too.
const transactionId = z.union([z.number().int().positive().safe(), z.string().regex(/^[A-Za-z0-9_-]{1,64}$/)]).transform(String);
const cents = z.coerce.number().int().positive().safe();
const createdSchema = z.object({ transaction_id: transactionId, qr_code: z.string().min(10).max(10000), qr_code_base64: z.string().max(2000000).nullish(), amount: cents, expires_at: z.string().max(40).nullish() });
const queriedSchema = z.object({ id: transactionId, status: z.string().min(1).max(40), amount: cents });
const customerSchema = z.object({ name: z.string().trim().min(3).max(120), email: z.string().email().max(200), document: z.string().regex(/^\d{11}$/), phone: z.string().regex(/^\d{10,11}$/) });
const chargeSchema = z.object({ reference: z.string().min(1).max(100), amount: z.number().int().positive().safe(), customer: customerSchema, postbackUrl: z.string().url().max(2048) });

export type ElevypayStatus = 'pending' | 'approved' | 'refunded' | 'failed';
export function mapElevypayStatus(raw: string): ElevypayStatus {
  const s = raw.toLowerCase();
  if (s === 'approved' || s === 'paid') return 'approved';
  if (s === 'refunded' || s === 'chargeback') return 'refunded';
  if (s === 'failed' || s === 'canceled' || s === 'cancelled' || s === 'expired' || s === 'refused') return 'failed';
  return 'pending';
}

export function elevypayPayload(input: unknown) {
  const c = chargeSchema.parse(input);
  // source=api_externa: products are not registered on ElevyPay, so productHash is not required.
  return { amount: c.amount, payment_method: 'pix', description: `Pedido #${c.reference}`, reference: c.reference, source: 'api_externa', postback_url: c.postbackUrl, customer: c.customer };
}

async function readResponse(response: Response) {
  // Never log provider bodies: they may echo credentials or customer data.
  if (!response.ok) throw new Error(`ElevyPay HTTP ${response.status}`);
  return response.json();
}

const expiry = (raw?: string | null) => {
  const parsed = raw ? Date.parse(raw) : NaN;
  return new Date(Number.isFinite(parsed) && parsed > Date.now() ? parsed : Date.now() + 3600e3).toISOString();
};

export async function createElevypayCharge(key: string, input: unknown) {
  const payload = elevypayPayload(input);
  // The documented API provides no idempotency guarantee: never retry this POST automatically.
  const response = await fetch(`${BASE}/api/v1/transaction.php`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'X-API-Key': key },
    body: JSON.stringify(payload), signal: AbortSignal.timeout(20000),
  });
  const result = createdSchema.parse(await readResponse(response));
  if (result.amount !== payload.amount) throw new Error('Amount mismatch');
  const image = result.qr_code_base64 ? (result.qr_code_base64.startsWith('data:') ? result.qr_code_base64 : `data:image/png;base64,${result.qr_code_base64}`) : null;
  return { providerId: result.transaction_id, code: result.qr_code, image, expiresAt: expiry(result.expires_at) };
}

export function elevypayVerifiedStatus(raw: unknown, providerId: string, amountCents: number) {
  const result = queriedSchema.parse(raw);
  if (result.id !== providerId || result.amount !== amountCents) throw new Error('Transaction mismatch');
  return mapElevypayStatus(result.status);
}

export async function fetchElevypayStatus(key: string, providerId: string, amountCents: number, timeout = 15000) {
  transactionId.parse(providerId);
  const response = await fetch(`${BASE}/api/v1/query.php?action=get_transaction&id=${encodeURIComponent(providerId)}`, {
    headers: { 'X-API-Key': key }, signal: AbortSignal.timeout(timeout),
  });
  return elevypayVerifiedStatus(await readResponse(response), providerId, amountCents);
}

export async function probeElevypay(key: string) {
  return fetch(`${BASE}/api/v1/query.php?action=list_transactions&external_id=probe`, { headers: { 'X-API-Key': key }, signal: AbortSignal.timeout(15000) });
}

// Pre-filter only: the webhook handler always re-queries the provider before changing an order.
const webhookSchema = z.object({ transaction_id: transactionId, amount: cents.optional() }).passthrough();
export function elevypayWebhookMatches(raw: unknown, providerId: string | null, amountCents: number) {
  const result = webhookSchema.safeParse(raw);
  return result.success && result.data.transaction_id === providerId && (result.data.amount === undefined || result.data.amount === amountCents);
}
