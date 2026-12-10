import { z } from 'zod';

/** Taxa de um gateway: porcentagem sobre a venda + valor fixo por venda paga. */
export const gatewayFeeSchema = z.object({
  percent: z.number().min(0).max(100),
  fixedCents: z.number().int().min(0).max(100000),
});
export type GatewayFee = z.infer<typeof gatewayFeeSchema>;
export const gatewayFeesSchema = z.record(z.string().regex(/^[a-z]{2,20}$/), gatewayFeeSchema);
export type GatewayFees = z.infer<typeof gatewayFeesSchema>;

export function parseGatewayFees(raw: unknown): GatewayFees {
  const r = gatewayFeesSchema.safeParse(raw);
  return r.success ? r.data : {};
}

/** Taxa em centavos de uma venda; nunca maior que o valor da venda. */
export function gatewayFeeCents(amountCents: number, fee: GatewayFee | undefined) {
  if (!fee || amountCents <= 0) return 0;
  return Math.min(amountCents, Math.round(amountCents * fee.percent / 100) + fee.fixedCents);
}
