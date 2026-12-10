import { SITE_ORIGIN } from "@/lib/site-origin";
import { hashToken } from './checkout-rules';

const OPEN = ['pending', 'processing', 'under_review'];

export const pixExpired = (expiresAt: string | null) => !!expiresAt && Date.parse(expiresAt) <= Date.now();

// Replaces an expired, still-unpaid Pix with a new charge of the same stored amount for the same order,
// on the same gateway that created the order. The amount always comes from the saved order.
export async function renewExpiredPix(orderId: string) {
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const { data: order } = await supabaseAdmin.from('payment_orders').select('id,status,amount,option_name,quantity,customer,address,provider_id,expires_at,webhook_hash,gateway').eq('id', orderId).maybeSingle();
  if (!order || !OPEN.includes(order.status) || !pixExpired(order.expires_at)) return null;
  if (!order.provider_id || !order.webhook_hash || !order.expires_at || Date.now() - Date.parse(order.expires_at) >= 23 * 3600e3) return null;
  const g = await import('./gateways.server');
  const gateway = g.asGateway(order.gateway);
  // KirvusPay blocks frequent status reads, and renewing without a read could charge a paid order twice.
  if (gateway === 'kirvuspay' || gateway === 'elevypay') return null;
  const key = g.gatewayKey(gateway);
  if (!key) return null;
  const status = await g.fetchVerifiedStatus(gateway, key, order.provider_id, order.amount);
  if (['approved', 'refunded', 'chargeback'].includes(status)) {
    const { persistVerifiedStatus } = await import('./payment-status.server');
    await persistVerifiedStatus(order, status);
    if (status === 'approved') { const { reportPaidOrder } = await import('./tiktok-events.server'); await reportPaidOrder(order.id).catch(() => {}); }
    return null;
  }
  // Concurrent opens share both key and callback: only one replacement charge is created.
  const renewalKey = await hashToken(`renew:${order.id}:${order.provider_id}:${order.expires_at}`);
  const webhookToken = await hashToken(`renew-webhook:${order.webhook_hash}:${renewalKey}`);
  const reference = gateway === 'flevopag' ? `${order.id}-${renewalKey.slice(0, 12)}` : order.id;
  if (await g.chargeExists(gateway, key, reference)) return null;
  const charge = await g.createCharge(gateway, key, { reference, idempotencyKey: renewalKey, amount: order.amount, customer: order.customer, address: order.address, postbackUrl: `${SITE_ORIGIN}/api/public/pixnerva/webhook?order=${order.id}&token=${webhookToken}` });
  // Conditional on the old charge so two simultaneous opens cannot overwrite each other.
  const update = supabaseAdmin.from('payment_orders').update({ provider_id: charge.providerId, pix_code: charge.code, pix_image: charge.image, expires_at: charge.expiresAt, webhook_hash: await hashToken(webhookToken), updated_at: new Date().toISOString() }).eq('id', order.id).in('status', OPEN).eq('provider_id', order.provider_id);
  const { data: saved } = await update.select('pix_code,amount').maybeSingle();
  if (saved) return { code: saved.pix_code as string, amount: saved.amount };
  const { data: current } = await supabaseAdmin.from('payment_orders').select('pix_code,amount,status,expires_at').eq('id', order.id).maybeSingle();
  return current?.pix_code && OPEN.includes(current.status) && !pixExpired(current.expires_at) ? { code: current.pix_code, amount: current.amount } : null;
}
