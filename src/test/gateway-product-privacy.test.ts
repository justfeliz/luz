import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { createPix } from '@/lib/pixnerva.functions';
import { renewExpiredPix } from '@/lib/pix-renew.server';
import { hashToken } from '@/lib/checkout-rules';

const mocks = vi.hoisted(() => ({ from: vi.fn(), read: vi.fn(), fetch: vi.fn() }));
vi.mock('@tanstack/react-start', () => ({
  createServerFn: () => ({ inputValidator: () => ({ handler: (fn: unknown) => fn }) }),
}));
vi.mock('@tanstack/react-start/server', () => ({ getRequest: () => new Request('http://localhost:8080') }));
vi.mock('@/integrations/supabase/client.server', () => ({ supabaseAdmin: { from: mocks.from } }));

const customer = { name: 'Cliente Teste', email: 'teste@example.com', document: '12345678901', phone: '11999999999' };
const data = {
  id: '11111111-1111-4111-8111-111111111111', token: 'a'.repeat(64), option: 'Norisk FF302 Soul Grand Prix Brasil · Tam 60',
  quantity: 1, shipping: 'padrao' as const, customer,
  address: { street: 'Rua Teste', number: '1', complement: '', neighborhood: 'Centro', city: 'São Paulo', state: 'SP', zipcode: '01001000' },
};
const sale = { id: 'provider-new', status: 'pending', amount: '68.34', pixCode: 'pix-code-test-12345', pixQrCode: 'pix-image-test-12345' };

describe('Gateway product privacy', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv('PIXNERVA_API_KEY', 'test-only-key');
    vi.stubGlobal('fetch', mocks.fetch);
    const chain = {
      select: () => chain, eq: () => chain, in: () => chain, is: () => chain,
      maybeSingle: mocks.read, insert: async () => ({ error: null }),
      update: () => chain, then: (resolve: (value: unknown) => unknown) => Promise.resolve({ error: null }).then(resolve),
    };
    mocks.from.mockReturnValue(chain);
    mocks.fetch.mockResolvedValue({ ok: true, json: async () => sale });
  });
  afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

  function assertPrivatePayload() {
    const post = mocks.fetch.mock.calls.find(([, init]) => init?.method === 'POST');
    expect(post).toBeDefined();
    const payload = JSON.parse(post?.[1].body ?? '{}');
    expect(payload).toEqual({ amount: 68.34, description: 'Pagamento de pedido', customer, expirationInSeconds: 3600, externalId: data.id, postbackUrl: expect.any(String) });
    expect(JSON.stringify(payload)).not.toMatch(/Kit Ferramentas|DingoBel Decorações|4 em 1|48Vf/);
  }

  it('creates a Pix without sending product names or selections', async () => {
    mocks.read.mockResolvedValue({ data: null, error: null });
    const result = await createPix({ data });
    expect(result).toHaveProperty('order.code', sale.pixCode);
    assertPrivatePayload();
  });

  it('retries an incomplete saved order without sending its product name', async () => {
    mocks.read.mockResolvedValue({ data: { ...data, access_hash: await hashToken(data.token), webhook_hash: await hashToken(await hashToken(`pixnerva-webhook:${data.token}`)), created_at: new Date(Date.now() - 60000).toISOString(), amount: 6834, option_name: 'Capacete Norisk FF302 Soul', pix_code: null }, error: null });
    const result = await createPix({ data });
    expect(result).toHaveProperty('order.code', sale.pixCode);
    assertPrivatePayload();
  });

  it('renews an expired Pix without sending the saved product name', async () => {
    mocks.read.mockResolvedValueOnce({ data: { id: data.id, status: 'pending', amount: 6834, option_name: 'Capacete Norisk FF302 Soul', quantity: 1, customer, provider_id: 'provider-old', webhook_hash: 'saved-hash', expires_at: new Date(Date.now() - 60000).toISOString() } });
    mocks.read.mockResolvedValueOnce({ data: { pix_code: sale.pixCode, amount: 6834 } });
    mocks.fetch.mockResolvedValueOnce({ ok: true, json: async () => ({ id: 'provider-old', status: 'expired', amount: '68.34' }) });
    expect(await renewExpiredPix(data.id)).toEqual({ code: sale.pixCode, amount: 6834 });
    assertPrivatePayload();
  });
});