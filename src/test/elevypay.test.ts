import { afterEach, expect, it, vi } from 'vitest';
import { createElevypayCharge, elevypayPayload, elevypayVerifiedStatus, elevypayWebhookMatches, fetchElevypayStatus } from '@/lib/elevypay.server';

afterEach(() => vi.unstubAllGlobals());
const input = { reference: '1001', amount: 9700, postbackUrl: 'https://tokmare.shop/api/public/pixnerva/webhook?order=1001&token=test', customer: { name: 'João da Silva', email: 'joao@email.com', document: '12345678909', phone: '11999999999' } };
it('sends R$97 as exactly 9700 integer cents without requiring a productHash', () => {
  expect(elevypayPayload(input)).toEqual({ amount: 9700, payment_method: 'pix', description: 'Pedido #1001', reference: '1001', source: 'api_externa', postback_url: input.postbackUrl, customer: input.customer });
  expect(() => elevypayPayload({ ...input, amount: 97.5 })).toThrow();
});
it('maps the live transaction response and Pix code', async () => {
  const fetcher = vi.fn().mockResolvedValue(Response.json({ status: 'success', payment_status: 'pending', transaction_id: 'ELE3XTVOH7Z', id: '1001', qr_code: '00020126580014br.gov.bcb.pix', qr_code_base64: null, amount: '9700', expires_at: '2099-01-01T00:00:00+00:00' }));
  vi.stubGlobal('fetch', fetcher);
  expect(await createElevypayCharge('test-key', input)).toMatchObject({ providerId: 'ELE3XTVOH7Z', code: '00020126580014br.gov.bcb.pix' });
  expect(fetcher.mock.calls[0]?.[0]).toBe('https://app.elevypay.com/api/v1/transaction.php');
  expect(fetcher.mock.calls[0]?.[1].headers['X-API-Key']).toBe('test-key');
});
it('rejects a charge created with a different amount', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ transaction_id: 'ELE1', qr_code: '00020126580014br.gov.bcb.pix', amount: 97 })));
  await expect(createElevypayCharge('test-key', input)).rejects.toThrow('Amount mismatch');
});
it('does not retry an uncertain creation', async () => {
  const fetcher = vi.fn().mockRejectedValue(new Error('timeout'));
  vi.stubGlobal('fetch', fetcher);
  await expect(createElevypayCharge('test-key', input)).rejects.toThrow('timeout');
  expect(fetcher).toHaveBeenCalledTimes(1);
});
it('re-reads status from the authenticated query endpoint', async () => {
  const fetcher = vi.fn().mockResolvedValue(Response.json({ id: 'ELE3XTVOH7Z', external_id: '1001', status: 'approved', amount: 9700 }));
  vi.stubGlobal('fetch', fetcher);
  expect(await fetchElevypayStatus('test-key', 'ELE3XTVOH7Z', 9700)).toBe('approved');
  expect(fetcher.mock.calls[0]?.[0]).toBe('https://app.elevypay.com/api/v1/query.php?action=get_transaction&id=ELE3XTVOH7Z');
});
it('maps statuses and rejects another transaction or amount', () => {
  expect(elevypayVerifiedStatus({ id: 'A1', status: 'paid', amount: 9700 }, 'A1', 9700)).toBe('approved');
  expect(elevypayVerifiedStatus({ id: 'A1', status: 'pending', amount: 9700 }, 'A1', 9700)).toBe('pending');
  expect(elevypayVerifiedStatus({ id: 'A1', status: 'refunded', amount: 9700 }, 'A1', 9700)).toBe('refunded');
  expect(() => elevypayVerifiedStatus({ id: 'A2', status: 'approved', amount: 9700 }, 'A1', 9700)).toThrow();
  expect(() => elevypayVerifiedStatus({ id: 'A1', status: 'approved', amount: 97 }, 'A1', 9700)).toThrow();
});
it('pre-filters postbacks to the saved transaction and cents', () => {
  const event = { event: 'transaction.approved', transaction_id: 'ELE3XTVOH7Z', status: 'approved', amount: 9700, payment_method: 'pix' };
  expect(elevypayWebhookMatches(event, 'ELE3XTVOH7Z', 9700)).toBe(true);
  expect(elevypayWebhookMatches(event, 'ELE0', 9700)).toBe(false);
  expect(elevypayWebhookMatches(event, 'ELE3XTVOH7Z', 97)).toBe(false);
});
