import { addonNames, addonPriceCents, standaloneCents, addonsSchema, extraHelmetsSchema, unitPrice, FIXED_CHECKOUT_CPF } from './checkout-rules';
import { standaloneId } from './order-product';
import { normalizeUtmifyTracking } from './utmify-tracking';

export type UtmifyOrder = {
  id: string; status: string; amount: number; quantity: number; option_name: string;
  customer: unknown; addons: unknown; extra_helmets: unknown; tracking_parameters: unknown;
  created_at: string; paid_at: string | null; utmify_refunded_at?: string | null;
};
export function utmifyStatus(status: string, paidAt: string | null) {
  if (status === 'approved') return paidAt ? 'paid' : null;
  if (['pending', 'processing', 'under_review'].includes(status)) return 'waiting_payment';
  if (status === 'failed') return 'refused';
  if (status === 'refunded') return 'refunded';
  if (status === 'chargeback') return 'chargedback';
  return null;
}
const utc = (date: string) => new Date(date).toISOString().slice(0, 19).replace('T', ' ');
export function buildUtmifyOrder(order: UtmifyOrder, isTest = false, feeCents = 0) {
  const fee = Math.max(0, Math.min(order.amount, Math.round(feeCents)));
  const status = utmifyStatus(order.status, order.paid_at);
  if (!status) throw new Error('Order has no authoritative UTMify status');
  const c = (order.customer ?? {}) as Record<string, unknown>;
  const text = (key: string) => typeof c[key] === 'string' ? c[key] : '';
  const productId = standaloneId(order.option_name);
  const line = (id: string, name: string, quantity: number, priceInCents: number) => ({ id, name, planId: null, planName: null, quantity, priceInCents });
  const products = [productId
    ? line(productId, order.option_name.includes(' · ') ? `${addonNames[productId]} · ${order.option_name.split(' · ').slice(1).join(' · ')}` : addonNames[productId], order.quantity, standaloneCents(productId, order.option_name))
    : line('mondial-afon-12l', 'Air Fryer Oven Mondial 12L · ' + order.option_name, order.quantity, Math.round(unitPrice * 100))];
  for (const item of addonsSchema.parse(order.addons ?? [])) products.push(line(item.id, addonNames[item.id], 1, addonPriceCents[item.id]));
  for (const item of extraHelmetsSchema.parse(order.extra_helmets ?? [])) products.push(line('mondial-afon-12l', `Air Fryer Oven Mondial 12L · ${item.model} · ${item.size}`, item.qty, Math.round(unitPrice * 100)));
  return {
    orderId: order.id, platform: 'Luzevela', paymentMethod: 'pix', status,
    createdAt: utc(order.created_at), approvedDate: order.paid_at ? utc(order.paid_at) : null,
    refundedAt: order.utmify_refunded_at ? utc(order.utmify_refunded_at) : null,
    customer: { name: text('name'), email: text('email'), phone: text('phone').replace(/\D/g, '') || null,
      // The checkout uses a fixed gateway CPF, not the customer's document.
      document: text('document') === FIXED_CHECKOUT_CPF ? null : text('document').replace(/\D/g, '') || null, country: 'BR' },
    products, trackingParameters: normalizeUtmifyTracking(order.tracking_parameters),
    commission: { totalPriceInCents: order.amount, gatewayFeeInCents: fee, userCommissionInCents: order.amount - fee, currency: 'BRL' },
    isTest,
  };
}