import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';

// Backup checkout: talks only to PixNerva, never to the store database, so it keeps working during database outages.
const input = z.object({
  name: z.string().trim().min(3).max(120), email: z.string().trim().email().max(160),
  phone: z.string().transform(v => v.replace(/\D/g, '')).pipe(z.string().min(10).max(13)),
  model: z.string().max(120), size: z.string().max(4),
});

export const createExternalPix = createServerFn({ method: 'POST' })
  .inputValidator((d: unknown) => input.parse(d))
  .handler(async ({ data }) => {
    const { unitPrice, helmetModels, helmetSizes, FIXED_CHECKOUT_CPF } = await import('./checkout-rules');
    if (!(helmetModels as readonly string[]).includes(data.model) || !(helmetSizes as readonly string[]).includes(data.size)) throw new Error('Modelo inválido');
    const key = process.env['PIXNERVA_API_KEY'];
    if (!key) throw new Error('PixNerva não configurada');
    const id = crypto.randomUUID();
    const r = await fetch('https://pixnerva.com.br/api/sales', {
      method: 'POST', signal: AbortSignal.timeout(25000),
      headers: { 'x-api-key': key, 'Content-Type': 'application/json', 'idempotency-key': id },
      body: JSON.stringify({ amount: unitPrice, description: 'Pagamento de pedido', expirationInSeconds: 3600, externalId: `ext-${id}`,
        customer: { name: data.name, email: data.email, phone: data.phone, document: FIXED_CHECKOUT_CPF } }),
    });
    if (!r.ok) { const detail = (await r.text().catch(() => '')).slice(0, 300); throw new Error(`O serviço de Pix recusou (HTTP ${r.status})${detail ? `: ${detail}` : '.'} Tente de novo.`); }
    const s = z.object({ id: z.string(), pixCode: z.string().min(10) }).parse(await r.json());
    return { id: s.id, code: s.pixCode, amount: unitPrice, proof: await saleProof(s.id, key) };
  });

export const checkExternalPix = createServerFn({ method: 'POST' })
  .inputValidator((d: unknown) => z.object({ id: z.string().min(1).max(100), proof: z.string().regex(/^[a-f0-9]{64}$/) }).parse(d))
  .handler(async ({ data }) => {
    const key = process.env['PIXNERVA_API_KEY'];
    // Only the browser that created this sale holds its proof.
    if (!key || data.proof !== await saleProof(data.id, key)) return { paid: false };
    const r = await fetch(`https://pixnerva.com.br/api/sales/${encodeURIComponent(data.id)}`, { headers: { 'x-api-key': key }, signal: AbortSignal.timeout(15000) });
    if (!r.ok) return { paid: false };
    const s = await r.json() as { status?: string };
    return { paid: ['paid', 'approved', 'completed'].includes(String(s.status).toLowerCase()) };
  });

export const listExternalSales = createServerFn({ method: 'POST' })
  .inputValidator((d: unknown) => z.object({ password: z.string().max(200) }).parse(d))
  .handler(async ({ data }) => {
    const expected = process.env['PAINEL_RESERVA_SENHA'];
    if (!expected || data.password !== expected) throw new Error('Senha incorreta');
    const r = await fetch('https://pixnerva.com.br/api/sales?limit=100', { headers: { 'x-api-key': process.env['PIXNERVA_API_KEY'] ?? '' }, signal: AbortSignal.timeout(20000) });
    if (!r.ok) throw new Error(`PixNerva HTTP ${r.status}`);
    const body = await r.json() as unknown;
    const list = (Array.isArray(body) ? body : (body as { data?: unknown[] }).data ?? []) as Record<string, unknown>[];
    return list.map(s => ({
      id: String(s['id'] ?? ''), status: String(s['status'] ?? ''), amount: Number(s['amount'] ?? 0),
      name: String((s['customer'] as { name?: string } | undefined)?.name ?? s['customerName'] ?? ''),
      createdAt: String(s['createdAt'] ?? s['created_at'] ?? ''),
    }));
  });

async function saleProof(id: string, key: string) {
  const { hashToken } = await import('./checkout-rules');
  return hashToken(`external-sale:${id}:${key}`);
}
