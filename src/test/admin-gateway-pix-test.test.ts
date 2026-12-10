import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ createCharge: vi.fn(), gatewayKey: vi.fn() }));
vi.mock('@/integrations/supabase/auth-middleware', () => ({ requireSupabaseAuth: {} }));
vi.mock('@tanstack/react-start', () => ({ createServerFn: () => { const chain: any = { middleware: () => chain, inputValidator: () => chain, handler: (fn: unknown) => fn }; return chain; } }));
vi.mock('@/lib/gateways.server', () => ({
  GATEWAYS: { sagacepay: { name: 'SagacePay', secret: 'SAGACEPAY_API_KEY' }, fruitfy: { name: 'Fruitfy', secret: 'FRUITFY_API_TOKEN' } },
  asGateway: (value: string) => value,
  gatewayKey: mocks.gatewayKey,
  createCharge: mocks.createCharge,
}));

import { generateGatewayTestPix, GATEWAY_TEST_AMOUNT_CENTS } from '@/lib/admin-gateway-test.functions';

type Handler = (input: any) => Promise<any>;
const handler = generateGatewayTestPix as unknown as Handler;
const context = (admin = true) => ({ userId: 'admin-test', supabase: { rpc: vi.fn().mockResolvedValue({ data: admin }) } });

beforeEach(() => {
  vi.restoreAllMocks();
  mocks.createCharge.mockReset();
  mocks.gatewayKey.mockReset().mockReturnValue('saved-key');
  mocks.createCharge.mockResolvedValue({ providerId: 'provider-1', code: '00020101021226580014br.gov.bcb.pix', image: null, expiresAt: '2026-11-26T06:00:00.000Z' });
});

describe('teste de geração de Pix no painel', () => {
  it('permite somente administradores', async () => {
    await expect(handler({ data: { gateway: 'sagacepay' }, context: context(false) })).rejects.toThrow('Forbidden');
    expect(mocks.createCharge).not.toHaveBeenCalled();
  });

  it('usa R$ 5,00 e mede o tempo até a resposta do gateway', async () => {
    vi.spyOn(Date, 'now').mockReturnValueOnce(1000).mockReturnValueOnce(2345);
    const result = await handler({ data: { gateway: 'sagacepay' }, context: context() });
    expect(result).toMatchObject({ ok: true, gateway: 'sagacepay', gatewayName: 'SagacePay', elapsedMs: 1345, amount: 500, providerId: 'provider-1' });
    expect(GATEWAY_TEST_AMOUNT_CENTS).toBe(500);
    const call = mocks.createCharge.mock.calls[0];
    if (!call) throw new Error('Chamada do gateway não registrada');
    const [gateway, key, charge] = call;
    expect(gateway).toBe('sagacepay');
    expect(key).toBe('saved-key');
    expect(charge.amount).toBe(500);
    expect(charge.reference).toBe(charge.idempotencyKey);
    expect(charge.postbackUrl).toContain(charge.reference);
  });

  it('não deixa um gateway desconhecido cair no PixNerva', async () => {
    await expect(handler({ data: { gateway: 'desconhecido' }, context: context() })).rejects.toThrow('Gateway inválido.');
    expect(mocks.createCharge).not.toHaveBeenCalled();
  });

  it('informa quando a chave não está cadastrada sem chamar o provedor', async () => {
    mocks.gatewayKey.mockReturnValue(undefined);
    const result = await handler({ data: { gateway: 'fruitfy' }, context: context() });
    expect(result).toMatchObject({ ok: false, gateway: 'fruitfy', elapsedMs: 0 });
    expect(mocks.createCharge).not.toHaveBeenCalled();
  });

  it('explica a recusa de R$ 5,00 quando a taxa supera a venda', async () => {
    mocks.createCharge.mockRejectedValue(new Error('Provider HTTP 400 {"message":"Valor muito baixo. A taxa (R$ 2.10) excede o valor da venda."}'));
    const result = await handler({ data: { gateway: 'sagacepay' }, context: context() });
    expect(result.message).toBe('O gateway recusou R$ 5,00 porque a taxa supera o valor da venda.');
    expect(result.message).not.toContain('R$ 2.10');
  });

  it('explica que a FruitFy pode exigir mais que R$ 5,00', async () => {
    mocks.createCharge.mockRejectedValue(new Error('Provider HTTP 422 {"errors":{"items.0.value":["valor inválido"]}}'));
    const result = await handler({ data: { gateway: 'fruitfy' }, context: context() });
    expect(result.message).toBe('A FruitFy recusou R$ 5,00; este gateway pode exigir um valor maior.');
  });

  it('retorna falha segura e o tempo mesmo quando o provedor recusa', async () => {
    mocks.createCharge.mockRejectedValue(new Error('Provider HTTP 400 detalhe interno'));
    vi.spyOn(Date, 'now').mockReturnValueOnce(5000).mockReturnValueOnce(6200);
    const result = await handler({ data: { gateway: 'sagacepay' }, context: context() });
    expect(result).toMatchObject({ ok: false, elapsedMs: 1200 });
    expect(result.message).not.toContain('detalhe interno');
  });
});
