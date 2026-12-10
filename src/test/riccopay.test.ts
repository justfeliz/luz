import { afterEach, expect, it, vi } from 'vitest';
import { createRiccopayCharge, riccopayVerifiedStatus, verifyRiccopaySignature } from '@/lib/riccopay.server';
import { createHmac } from 'node:crypto';

afterEach(() => vi.unstubAllGlobals());
const input = { reference: 'order-test', amount: 6895, customer: { name: 'Teste RiccoPay', document: '99408925009' } };
it('sends integer cents and the fixed CPF, without creating per-charge webhooks', async () => {
 const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify({ id: 'ch_test', amount: 6895, external_id: input.reference, status: 'pending', pix_code: '000201-test-code', gateway_error: null }), { status: 201 }));
 vi.stubGlobal('fetch', fetcher);
 expect(await createRiccopayCharge('test-key', input)).toHaveProperty('providerId', 'ch_test');
 const payload = JSON.parse(fetcher.mock.calls[0]?.[1].body);
 expect(payload.amount).toBe(6895);
 expect(payload.payer_document).toBe('99408925009');
 expect(payload.callbackUrl).toBeUndefined();
});
it('does not treat 201 without a Pix code as success', async () => {
 vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ id: 'ch_test', amount: 6895, external_id: input.reference, status: 'pending', pix_code: null, gateway_error: 'failure' }), { status: 201 })));
 await expect(createRiccopayCharge('test-key', input)).rejects.toThrow('não emitiu');
});
it('validates paid charge identity and cents before approval', () => {
 expect(riccopayVerifiedStatus({ id: 'ch_test', amount: 6895, status: 'paid' }, 'ch_test', 6895)).toBe('approved');
 expect(() => riccopayVerifiedStatus({ id: 'other', amount: 6895, status: 'paid' }, 'ch_test', 6895)).toThrow();
 expect(() => riccopayVerifiedStatus({ id: 'ch_test', amount: 2, status: 'paid' }, 'ch_test', 6895)).toThrow();
});
it('accepts only signed unchanged bodies within five minutes', async () => {
 const timestamp = 1794327600; const body = '{"type":"webhook.test"}';
 const hex = createHmac('sha256', 'test-secret').update(`${timestamp}.${body}`).digest('hex');
 const header = `t=${timestamp},v1=${hex}`;
 expect(await verifyRiccopaySignature('test-secret', header, body, timestamp * 1000)).toBe(true);
 expect(await verifyRiccopaySignature('wrong-secret', header, body, timestamp * 1000)).toBe(false);
 expect(await verifyRiccopaySignature('test-secret', header, body + ' ', timestamp * 1000)).toBe(false);
 expect(await verifyRiccopaySignature('test-secret', header, body, (timestamp + 301) * 1000)).toBe(false);
});