import { createFileRoute } from '@tanstack/react-router';
import { authenticateCronRequest } from '@/integrations/supabase/cron-auth';

// Scheduled safety net: re-reads open Pix orders from the provider (authoritative) and retries
// TikTok Purchase reports that were not accepted, so a missed webhook never loses a sale or conversion.
export const Route = createFileRoute('/api/public/jobs/reconcile-payments')({
  server: { handlers: { POST: async ({ request }) => {
    const authFailure = await authenticateCronRequest(request);
    if (authFailure) return authFailure;
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const { reportPaidOrder } = await import('@/lib/tiktok-events.server');
    const { refreshOrderStatus } = await import('@/lib/payment-status.server');
    const { retryUtmifyOrders } = await import('@/lib/utmify.server');
    await retryUtmifyOrders();
    // Retry approved orders whose Purchase was not accepted yet (TikTok accepts events up to 7 days old).
    const week = new Date(Date.now() - 6.5 * 864e5).toISOString();
    const { data: retry } = await supabaseAdmin.from('payment_orders').select('id').eq('status', 'approved')
      .is('tiktok_sent_at', null).gte('paid_at', week).order('updated_at', { ascending: true }).order('id', { ascending: true }).limit(25);
    for (const o of retry ?? []) await reportPaidOrder(o.id).catch(() => {});
    // Fresh orders (last 3h) are checked every run, in parallel, so a paid Pix counts within a minute;
    // older open orders rotate in a bounded batch by last check, without being dropped.
    const sel = 'id,status,amount,provider_id,gateway';
    const recentSince = new Date(Date.now() - 3 * 3600e3).toISOString();
    const [{ data: recent, error: recentError }, { data: older, error: openError }] = await Promise.all([
      supabaseAdmin.from('payment_orders').select(sel).in('status', ['pending', 'processing', 'under_review']).not('provider_id', 'is', null)
        .neq('gateway', 'kirvuspay').gte('created_at', recentSince).order('created_at', { ascending: false }).limit(60),
      supabaseAdmin.from('payment_orders').select(sel).in('status', ['pending', 'processing', 'under_review']).not('provider_id', 'is', null)
        .neq('gateway', 'kirvuspay').lt('created_at', recentSince).order('updated_at', { ascending: true }).order('id', { ascending: true }).limit(15),
    ]);
    if (openError || recentError) return new Response('Read failed', { status: 503 });
    let checked = 0, approved = 0;
    const checkOne = async (order: NonNullable<typeof recent>[number]) => {
      try {
        const status = await refreshOrderStatus(order, 8000);
        checked++;
        if (status === 'approved') { approved++; await reportPaidOrder(order.id).catch(() => {}); }
      } catch (error) { console.error('Reconcile failed', { orderId: order.id, reason: error instanceof Error ? error.name : 'unknown' }); }
    };
    const queue = [...(recent ?? []), ...(older ?? [])];
    for (let i = 0; i < queue.length; i += 10) await Promise.all(queue.slice(i, i + 10).map(checkOne));
    // KirvusPay blocks the whole account when polled often: poll only when its block has expired, pace runs,
    // and on a refusal wait the full retry time it asks for (any read during the block extends it).
    const { KirvuspayBlocked, KIRVUS_POLL_GAP_S } = await import('@/lib/kirvuspay.server');
    const { data: ps } = await supabaseAdmin.from('payment_settings').select('kirvus_next_poll_at').eq('id', 1).maybeSingle();
    let kirvus = 'skipped';
    if (!ps?.kirvus_next_poll_at || Date.parse(ps.kirvus_next_poll_at) <= Date.now()) {
      const setNext = (s: number) => supabaseAdmin.from('payment_settings').update({ kirvus_next_poll_at: new Date(Date.now() + s * 1000).toISOString() }).eq('id', 1);
      await setNext(KIRVUS_POLL_GAP_S);
      kirvus = 'polled';
      const day = new Date(Date.now() - 864e5).toISOString();
      const { data: kv } = await supabaseAdmin.from('payment_orders').select('id,status,amount,provider_id,gateway')
        .in('status', ['pending', 'processing', 'under_review']).not('provider_id', 'is', null).eq('gateway', 'kirvuspay').gte('created_at', day)
        .order('updated_at', { ascending: true }).order('id', { ascending: true }).limit(10);
      for (const order of kv ?? []) {
        try {
          const status = await refreshOrderStatus(order, 8000);
          checked++;
          console.log('Kirvus poll result', { orderId: order.id, status });
          if (status === 'approved') { approved++; await reportPaidOrder(order.id).catch(() => {}); }
          await new Promise((r) => setTimeout(r, 1500));
        } catch (error) {
          if (error instanceof KirvuspayBlocked) { await setNext(error.retryAfterSeconds + 60); kirvus = 'blocked'; console.error('Reconcile blocked', { orderId: order.id }); break; }
          // One unreadable order must not block the rest: log and keep going.
          console.error('Reconcile failed', { orderId: order.id, reason: error instanceof Error ? error.message.slice(0, 200) : 'unknown' });
        }
      }
    }
    // Retry paid orders Trackfinder has not accepted yet (e.g. 402 no balance).
    const { reportTrackfinder } = await import('@/lib/trackfinder.server');
    const { data: tf } = await supabaseAdmin.from('payment_orders').select('id').eq('status', 'approved')
      .is('trackfinder_sent_at', null).gte('paid_at', week).order('updated_at', { ascending: true }).order('id', { ascending: true }).limit(25);
    for (const o of tf ?? []) await reportTrackfinder(o.id).catch(() => {});
    const { reportDialog } = await import('@/lib/dialog.server');
    const { data: dl } = await supabaseAdmin.from('payment_orders').select('id').eq('status', 'approved')
      .is('dialog_sent_at', null).gte('paid_at', new Date(Date.now() - 864e5).toISOString()).order('paid_at', { ascending: true }).limit(25);
    for (const o of dl ?? []) await reportDialog(o.id).catch(() => {});
    // Fill the city of visitors recorded without one, a bounded batch per run.
    const { backfillLeadCities } = await import('@/lib/lead-city-backfill.server');
    const cities = await backfillLeadCities().catch(() => ({ filled: 0, looked: 0, failed: true }));
    return Response.json({ checked, approved, retried: retry?.length ?? 0, cities });
  } } },
});
