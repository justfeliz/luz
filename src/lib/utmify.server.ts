import { buildUtmifyOrder, utmifyStatus } from './utmify-order';
import { advertisingRegionAllowed } from './advertising-region';

// Provider response bodies may echo personal data or credentials: retain only safe metadata.
export async function sendUtmifyPayload(payload: ReturnType<typeof buildUtmifyOrder>) {
  const token = process.env['UTMIFY_API_TOKEN'];
  if (!token) return { accepted: false, http: null, reason: 'not_configured' };
  try {
    const response = await fetch('https://api.utmify.com.br/api-credentials/orders', {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'x-api-token': token },
      body: JSON.stringify(payload), signal: AbortSignal.timeout(8000), redirect: 'manual',
    });
    const body = await response.json().catch(() => null) as { ok?: boolean; OK?: boolean; success?: boolean; error?: unknown } | null;
    const accepted = response.ok && body?.ok !== false && body?.OK !== false && body?.success !== false && !body?.error;
    return { accepted, http: response.status, reason: accepted ? 'accepted' : 'provider_rejected' };
  } catch { return { accepted: false, http: null, reason: 'network_or_timeout' }; }
}

export async function reportUtmifyOrder(orderId: string) {
  if (!process.env['UTMIFY_API_TOKEN']) return;
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const lock = crypto.randomUUID();
  const { data, error } = await supabaseAdmin.rpc('claim_utmify_order', { p_order_id: orderId, p_lock_token: lock });
  if (error) throw new Error('UTMify claim failed');
  const order = data?.[0];
  if (!order) return;
  const status = utmifyStatus(order.status, order.paid_at);
  let result = { accepted: false, http: null as number | null, reason: 'invalid_status' };
  try {
    const { data: lead } = await supabaseAdmin.from('leads').select('country,advertising_blocked').eq('id', order.lead_id ?? '').maybeSingle();
    if (order.advertising_blocked !== false || lead?.advertising_blocked !== false || !advertisingRegionAllowed(lead?.country)) {
      result.reason = 'privacy_blocked';
    } else if (status === order.utmify_sent_status) {
      result = { accepted: true, http: null, reason: 'already_sent' };
    } else if (status) {
      const [{ data: o }, { data: ps }] = await Promise.all([
        supabaseAdmin.from('payment_orders').select('gateway').eq('id', order.id).maybeSingle(),
        supabaseAdmin.from('payment_settings').select('gateway_fees').eq('id', 1).maybeSingle(),
      ]);
      const { parseGatewayFees, gatewayFeeCents } = await import('./gateway-fees');
      const fee = o?.gateway ? gatewayFeeCents(order.amount, parseGatewayFees(ps?.gateway_fees)[o.gateway]) : 0;
      result = await sendUtmifyPayload(buildUtmifyOrder(order, false, fee));
    }
  } catch { result.reason = 'delivery_failed'; }
  const complete = result.accepted || result.reason === 'privacy_blocked';
  const { error: saveError } = await supabaseAdmin.rpc('complete_utmify_order', {
    p_order_id: orderId, p_lock_token: lock, p_order_status: order.status,
    p_sent_status: result.accepted ? status ?? '' : '', p_complete: complete,
    p_result: { ...result, status, attempted_at: new Date().toISOString() },
  });
  if (saveError) throw new Error('UTMify result persistence failed');
}

export async function retryUtmifyOrders() {
  if (!process.env['UTMIFY_API_TOKEN']) return;
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const { data, error } = await supabaseAdmin.from('payment_orders').select('id')
    .eq('utmify_enabled', true).lte('utmify_next_attempt_at', new Date().toISOString())
    .gte('created_at', new Date(Date.now() - 6.9 * 864e5).toISOString())
    .order('utmify_next_attempt_at').order('id').limit(50);
  if (error) throw new Error('UTMify queue read failed');
  for (let i = 0; i < (data?.length ?? 0); i += 10) await Promise.all((data ?? []).slice(i, i + 10).map(o => reportUtmifyOrder(o.id).catch(() => {})));
}