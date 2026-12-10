import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { SITE_ORIGIN } from '@/lib/site-origin';

export const GATEWAY_TEST_AMOUNT_CENTS = 500;

export type GatewayTestResult = {
  ok: boolean;
  gateway: string;
  gatewayName: string;
  elapsedMs: number;
  message: string;
  amount?: number;
  reference?: string;
  providerId?: string;
  code?: string;
  expiresAt?: string;
};

/** Creates a real provider charge for diagnostics, without creating a store order or advertising event. */
export const generateGatewayTestPix = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { gateway: string }) => {
    if (!input || typeof input.gateway !== 'string') throw new Error('Gateway inválido.');
    return { gateway: input.gateway };
  })
  .handler(async ({ data, context }): Promise<GatewayTestResult> => {
    const { data: isAdmin } = await context.supabase.rpc('has_role', { _user_id: context.userId, _role: 'admin' });
    if (!isAdmin) throw new Error('Forbidden');

    const g = await import('./gateways.server');
    if (!Object.keys(g.GATEWAYS).includes(data.gateway)) throw new Error('Gateway inválido.');
    const gateway = g.asGateway(data.gateway);
    const gatewayName = g.GATEWAYS[gateway].name;
    const key = g.gatewayKey(gateway);
    if (!key) return { ok: false, gateway, gatewayName, elapsedMs: 0, message: 'A chave deste gateway não está cadastrada.' };

    const reference = crypto.randomUUID();
    const started = Date.now();
    try {
      const charge = await g.createCharge(gateway, key, {
        reference,
        idempotencyKey: reference,
        amount: GATEWAY_TEST_AMOUNT_CENTS,
        customer: {
          name: 'TESTE DE GATEWAY - NAO ENTREGAR',
          email: 'teste-gateway@example.com',
          document: '99408925009',
          phone: '11999999999',
        },
        address: {
          street: 'Avenida Paulista', number: '1000', complement: '', neighborhood: 'Bela Vista',
          city: 'São Paulo', state: 'SP', zipcode: '01310100',
        },
        postbackUrl: `${SITE_ORIGIN}/api/public/pixnerva/webhook?order=${reference}&token=gateway-test`,
      });
      const elapsedMs = Date.now() - started;
      return {
        ok: true, gateway, gatewayName, elapsedMs, amount: GATEWAY_TEST_AMOUNT_CENTS,
        reference, providerId: charge.providerId, code: charge.code, expiresAt: charge.expiresAt,
        message: `Pix gerado em ${(elapsedMs / 1000).toFixed(2).replace('.', ',')} s.`,
      };
    } catch (error) {
      const elapsedMs = Date.now() - started;
      console.error('Admin gateway Pix test failed', {
        gateway,
        reason: error instanceof Error ? `${error.name}: ${error.message.slice(0, 120)}` : 'unknown',
      });
      const testAmount = `R$ ${(GATEWAY_TEST_AMOUNT_CENTS / 100).toFixed(2).replace('.', ',')}`;
      const lowAmount = error instanceof Error && /valor muito baixo|taxa.*excede/i.test(error.message);
      const fruitfyLowAmount = gateway === 'fruitfy' && error instanceof Error && /items(?:\.0|\[0\])\.value/i.test(error.message);
      const message = lowAmount
        ? `O gateway recusou ${testAmount} porque a taxa supera o valor da venda.`
        : fruitfyLowAmount
          ? `A FruitFy recusou ${testAmount}; este gateway pode exigir um valor maior.`
          : error instanceof Error && error.name === 'TimeoutError'
            ? 'O gateway não respondeu dentro do prazo.'
            : 'O gateway não gerou o Pix. Confira a chave e tente novamente.';
      return { ok: false, gateway, gatewayName, elapsedMs, message };
    }
  });
