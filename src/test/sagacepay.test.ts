import { afterEach, describe, expect, it, vi } from 'vitest';
import { asGateway, createCharge, fetchVerifiedStatus, gatewayKey } from '@/lib/gateways.server';

const charge = {
  reference: '8e0c7990-416b-4f2f-a970-d40f40d2f35f',
  idempotencyKey: '8e0c7990-416b-4f2f-a970-d40f40d2f35f',
  amount: 6834,
  customer: { name: 'Cliente Teste', email: 'teste@example.com', document: '12345678909', phone: '11999999999' },
  address: {},
  postbackUrl: 'https://example.com/api/public/pixnerva/webhook?order=8e0c7990-416b-4f2f-a970-d40f40d2f35f&token=test',
};

afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

describe('SagacePay', () => {
  it('uses the dedicated key or the credential already saved for this integration', () => {
    expect(asGateway('sagacepay')).toBe('sagacepay');
    vi.stubEnv('SAGACEPAY_API_KEY', '');
    vi.stubEnv('STRIPE_LIVE_API_KEY', 'saved-key');
    expect(gatewayKey('sagacepay')).toBe('saved-key');
    vi.stubEnv('SAGACEPAY_API_KEY', 'dedicated-key');
    expect(gatewayKey('sagacepay')).toBe('dedicated-key');
  });

  it('creates an idempotent Pix with the exact real amount, customer and per-order callback', async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify({
      id: 'provider-sale-1', status: 'pending', amount: 68.34,
      pixCode: '00020101021226580014br.gov.bcb.test', pixQrCode: 'https://sagacepay.com/api/qr/test',
    }), { status: 201 }));
    vi.stubGlobal('fetch', fetcher);
    const created = await createCharge('sagacepay', 'test-key', charge);
    expect(created).toEqual({ providerId: 'provider-sale-1', code: '00020101021226580014br.gov.bcb.test', image: 'https://sagacepay.com/api/qr/test', expiresAt: expect.any(String) });
    const call = fetcher.mock.calls[0];
    if (!call) throw new Error('Missing provider request');
    const [url, init] = call;
    expect(url).toBe('https://sagacepay.com/api/sales');
    expect(init.method).toBe('POST');
    expect(init.headers).toMatchObject({ 'x-api-key': 'test-key', 'Content-Type': 'application/json', 'idempotency-key': charge.reference });
    expect(JSON.parse(init.body)).toEqual({ amount: 68.34, description: 'Pagamento de pedido', customer: charge.customer, expirationInSeconds: 3600, externalId: charge.reference, postbackUrl: charge.postbackUrl });
  });

  it('approves only the saved provider id and exact amount, including decimal strings', async () => {
    vi.stubGlobal('fetch', vi.fn().mockImplementation(async () => new Response(JSON.stringify({ id: 'provider-sale-1', status: 'paid', amount: '68.34' }), { status: 200 })));
    await expect(fetchVerifiedStatus('sagacepay', 'test-key', 'provider-sale-1', 6834)).resolves.toBe('approved');
    await expect(fetchVerifiedStatus('sagacepay', 'test-key', 'other-sale', 6834)).rejects.toThrow('Transaction mismatch');
  });

  it('rejects a charge whose returned amount differs from the server-derived total', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ id: 'provider-sale-1', amount: 0.01, pixCode: '00020101021226580014br.gov.bcb.test', pixQrCode: 'https://sagacepay.com/api/qr/test' }), { status: 201 })));
    await expect(createCharge('sagacepay', 'test-key', charge)).rejects.toThrow('Amount mismatch');
  });
});
