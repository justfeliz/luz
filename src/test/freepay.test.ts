import { afterEach, describe, expect, it, vi } from 'vitest';
import { createCharge, fetchVerifiedStatus, asGateway, gatewayKey } from '@/lib/gateways.server';
import { freepayVerifiedStatus } from '@/lib/freepay.server';

const charge = { reference: 'order-1', idempotencyKey: 'order-1', amount: 6895, customer: { name: 'Cliente Teste', email: 'test@example.com', document: '99408925009', phone: '11999999999' }, address: {}, postbackUrl: 'https://example.com/webhook?token=test' };
const status = { id: 'provider-1', amount: 6895, payment_method: 'pix', status: 'PAID' };
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

describe('FreePay Brasil', () => {
  it('recognizes the gateway and requires both credentials', () => {
    expect(asGateway('freepay')).toBe('freepay');
    vi.stubEnv('FREEPAY_PUBLIC_KEY', 'test-public'); vi.stubEnv('FREEPAY_SECRET_KEY', '');
    expect(gatewayKey('freepay')).toBeUndefined();
    vi.stubEnv('FREEPAY_SECRET_KEY', 'test-secret');
    expect(gatewayKey('freepay')).toBe(btoa('test-public:test-secret'));
  });
  it('sends the fixed CPF, cents, generic item and token webhook then returns the copy/paste QR', async () => {
    const fetch = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ success: true, data: { ...status, status: 'PENDING', pix: { qr_code: '000201-test-pix-code', expiration_date: '2099-01-01T00:00:00+00:00' } } }) });
    vi.stubGlobal('fetch', fetch);
    expect(await createCharge('freepay', 'test-key', charge)).toEqual({ providerId: 'provider-1', code: '000201-test-pix-code', image: null, expiresAt: '2099-01-01T00:00:00+00:00' });
    const call = fetch.mock.calls[0];
    if (!call) throw new Error('Missing provider request');
    const [url, init] = call;
    expect(url).toBe('https://api.freepaybrasil.com/v1/payment-transaction/create');
    expect(init.headers.Authorization).toBe('Basic test-key');
    expect(JSON.parse(init.body)).toEqual({ payment_method: 'pix', amount: 6895, customer: { name: 'Cliente Teste', email: 'test@example.com', document: { type: 'cpf', number: '99408925009' }, phone: '5511999999999' }, items: [{ title: 'Pagamento de pedido', unit_price: 6895, quantity: 1, tangible: true, external_ref: 'order-1' }], pix: { expires_in_days: 1 }, postback_url: charge.postbackUrl });
  });
  it('approves only matching Pix transaction id and exact cents', () => {
    expect(freepayVerifiedStatus(status, 'provider-1', 6895)).toBe('approved');
    expect(() => freepayVerifiedStatus(status, 'other', 6895)).toThrow();
    expect(() => freepayVerifiedStatus(status, 'provider-1', 6894)).toThrow();
    expect(() => freepayVerifiedStatus({ ...status, payment_method: 'credit_card' }, 'provider-1', 6895)).toThrow();
    expect(() => freepayVerifiedStatus({ ...status, status: 'UNKNOWN' }, 'provider-1', 6895)).toThrow();
  });
  it.each([['PENDING', 'pending'], ['REFUSED', 'failed'], ['EXPIRED', 'failed'], ['REFUNDED', 'refunded'], ['CHARGEBACK', 'chargeback'], ['PRECHARGEBACK', 'under_review']])('maps %s to %s', (provider, internal) => {
    expect(freepayVerifiedStatus({ ...status, status: provider }, 'provider-1', 6895)).toBe(internal);
  });
  it('requeries the authenticated API instead of trusting webhook data', async () => {
    const fetch = vi.fn().mockResolvedValue({ ok: true, json: async () => status }); vi.stubGlobal('fetch', fetch);
    expect(await fetchVerifiedStatus('freepay', 'test-key', 'provider-1', 6895)).toBe('approved');
    expect(fetch.mock.calls[0]?.[0]).toBe('https://api.freepaybrasil.com/v1/payment-transaction/info/provider-1');
  });
  it('rejects a created charge with a mismatched total', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({ success: true, data: { ...status, amount: 1, pix: { qr_code: '000201-test-pix-code', expiration_date: '2099-01-01T00:00:00+00:00' } } }) }));
    await expect(createCharge('freepay', 'test-key', charge)).rejects.toThrow('Amount mismatch');
  });
});