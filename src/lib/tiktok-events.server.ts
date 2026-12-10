import { SITE_ORIGIN } from "@/lib/site-origin";
import { PURCHASE_EVENT, paidEventId } from './tiktok-diagnostic';
import { orderProduct } from './order-product';
import { advertisingRegionAllowed } from './advertising-region';
import { hashedMatch } from './tiktok-hash';
// Reports a real approved purchase; API receipt alone does not establish campaign attribution.


export async function reportPaidOrder(orderId: string) {
  await Promise.all([
    import('./utmify.server').then(m => m.reportUtmifyOrder(orderId)).catch(() => {}),
    reportExistingPaidIntegrations(orderId),
  ]);
}

async function reportExistingPaidIntegrations(orderId: string) {
  await import("./trackfinder.server").then(m => m.reportTrackfinder(orderId)).catch(() => {});
  await import("./dialog.server").then(m => m.reportDialog(orderId)).catch(() => {});
  await import("./pushcut.server").then(m => m.notifyPushcut(orderId)).catch(() => {});
  await import("./meta-capi.server").then(m => m.reportMetaPurchase(orderId)).catch(() => {});
  const token = process.env["TIKTOK_ACCESS_TOKEN"]; const pixel = process.env["TIKTOK_PIXEL_ID"]?.trim();
  if (!token || !pixel) return;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  // Atomic claim: only one caller (webhook or status check) sends the event.
  const { data: order } = await supabaseAdmin.from("payment_orders").update({ tiktok_sent_at: new Date().toISOString(), updated_at: new Date().toISOString() })
    .eq("id", orderId).eq("status", "approved").not("paid_at", "is", null).is("tiktok_sent_at", null).select("id,amount,quantity,paid_at,option_name,customer,lead_id,advertising_blocked").maybeSingle();
  if (!order) return;
  const product = orderProduct(order.option_name ?? 'Capacete');
  const leadQuery = supabaseAdmin.from("leads").select("ttclid,ttp,user_agent,ip,country,landing,advertising_blocked");
  // The order keeps its own lead link; leads.order_id only tracks the most recent Pix and can point elsewhere.
  const { data: lead } = await (order.lead_id ? leadQuery.eq("id", order.lead_id) : leadQuery.eq("order_id", orderId)).maybeSingle();
  if (!advertisingRegionAllowed(lead?.country) || order.advertising_blocked !== false || lead?.advertising_blocked !== false) {
    await supabaseAdmin.from("payment_orders").update({ tiktok_result: "skipped: region", ...(!lead?.country ? { tiktok_sent_at: null } : {}) }).eq("id", orderId); return;
  }
  const user: Record<string, string> = {
    ...(lead.ttclid ? { ttclid: lead.ttclid } : {}), ...(lead.ttp ? { ttp: lead.ttp } : {}),
    ...(lead.user_agent ? { user_agent: lead.user_agent } : {}), ...(lead.ip ? { ip: lead.ip } : {}),
    ...(await hashedMatch({ email: (order.customer as { email?: string } | null)?.email, phone: (order.customer as { phone?: string } | null)?.phone, externalId: order.id })),
  };
  const body = {
    event_source: "web", event_source_id: pixel,
    data: [{
      event: PURCHASE_EVENT, event_time: Math.floor(+new Date(order.paid_at ?? '') / 1000), event_id: paidEventId(order.id),
      user,
      page: { url: `${SITE_ORIGIN}${(lead.landing ?? "/").split('?')[0]}` },
      properties: { currency: "BRL", value: Number((order.amount / 100).toFixed(2)), content_type: "product",
        contents: [{ content_id: product.contentId, content_name: product.name, quantity: order.quantity }] },
    }],
  };
  let result = "error"; let accepted = false;
  try {
    const r = await fetch("https://business-api.tiktok.com/open_api/v1.3/event/track/", { method: "POST", headers: { "Access-Token": token, "Content-Type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(10000) });
    const j = (await r.json().catch(() => ({}))) as { code?: number; request_id?: string };
    accepted = r.ok && j.code === 0;
    result = JSON.stringify({ accepted, http:r.status, code:j.code ?? null, request_id:typeof j.request_id === 'string' && /^[a-zA-Z0-9_-]{1,150}$/.test(j.request_id) ? j.request_id : null, event:PURCHASE_EVENT, event_id:paidEventId(order.id), attempted_at:new Date().toISOString(),mode:'live' });
  } catch { result = "error: timeout"; }
  const { error } = await supabaseAdmin.from("payment_orders").update({ tiktok_result: result, ...(accepted ? {} : { tiktok_sent_at: null }) }).eq("id", orderId);
  if (error) {
    await supabaseAdmin.from('payment_orders').update({ tiktok_sent_at: null }).eq('id', orderId);
    throw new Error('TikTok response persistence failed');
  }
}

// Self-healing backup that does not depend on the scheduler: any approved webhook also flushes a few
// recent paid orders whose Pushcut/TikTok report is still missing (claims keep each report single).
export async function catchUpPaidOrders(limit = 5) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const since = new Date(Date.now() - 6.5 * 864e5).toISOString();
  const { data } = await supabaseAdmin.from("payment_orders").select("id").eq("status", "approved")
    .or("tiktok_sent_at.is.null,pushcut_sent_at.is.null").gte("paid_at", since).order("paid_at", { ascending: false }).limit(limit);
  for (const o of data ?? []) await reportPaidOrder(o.id).catch(() => {});
}
