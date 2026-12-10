import { verifiedStatus } from './checkout-rules';

type Order = { id: string; provider_id: string | null; status: string; amount: number };

export async function persistProviderStatus(order: Order, raw: unknown) {
  return persistVerifiedStatus(order, verifiedStatus(raw, order.provider_id ?? order.id, order.amount));
}

// Compare-and-set prevents a delayed query or an old renewed charge from undoing approval.
export async function persistVerifiedStatus(order: Order, status: string) {
  if (order.status === 'approved' && ['pending', 'failed', 'processing', 'under_review'].includes(status)) return order.status;
  if (['refunded', 'chargeback'].includes(order.status) && status !== order.status) return order.status;
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  let query = supabaseAdmin.from('payment_orders').update({ status, updated_at: new Date().toISOString() }).eq('id', order.id).eq('status', order.status);
  query = order.provider_id ? query.eq('provider_id', order.provider_id) : query.is('provider_id', null);
  const { data: saved, error } = await query.select('status').maybeSingle();
  if (error) throw new Error('Payment status persistence failed');
  if (saved) return saved.status;
  const { data: current, error: readError } = await supabaseAdmin.from('payment_orders').select('status').eq('id', order.id).maybeSingle();
  if (readError || !current) throw new Error('Payment status read failed');
  return current.status;
}

/** Re-queries the order's own gateway and persists the authoritative result. */
export async function refreshOrderStatus(order: Order & { gateway: string }, timeout?: number) {
  const g = await import('./gateways.server');
  const gateway = g.asGateway(order.gateway);
  const key = g.gatewayKey(gateway);
  if (!key) throw new Error('Gateway key missing');
  const status = await g.fetchVerifiedStatus(gateway, key, order.provider_id ?? order.id, order.amount, timeout);
  return persistVerifiedStatus(order, status);
}
