import { trackerEnabled } from './integration-settings';
import { brazilPhone } from './customer-matching';
import { orderProduct } from './order-product';
// Sends each authoritatively paid order to Trackfinder exactly once (atomic claim, released on failure for retry).
export async function reportTrackfinder(orderId: string) {
  const key = process.env["TRACKFINDER_WEBHOOK_KEY"];
  if (!key || !trackerEnabled(process.env["ACTIVE_TRACKER"], 'trackfinder')) return;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: order } = await supabaseAdmin.from("payment_orders").update({ trackfinder_sent_at: new Date().toISOString(), updated_at: new Date().toISOString() })
    .eq("id", orderId).eq("status", "approved").not("paid_at", "is", null).is("trackfinder_sent_at", null)
    .select("id,amount,quantity,option_name,customer,address").maybeSingle();
  if (!order) return;
  const c = (order.customer ?? {}) as { name?: string; email?: string; phone?: string };
  const a = (order.address ?? {}) as { street?: string; number?: string; complement?: string; neighborhood?: string; city?: string; state?: string; zipcode?: string };
  const phone = brazilPhone(c.phone);
  const zip = (a.zipcode ?? "").replace(/\D/g, "");
  const body = {
    webhook_key: key,
    external_order_id: order.id,
    customer_name: c.name ?? "",
    customer_email: c.email ?? "",
    customer_phone: phone ? `+${phone}` : "",
    customer_address: [a.street, a.number, a.complement, a.neighborhood].filter(Boolean).join(", "),
    customer_city: a.city ?? "",
    customer_state: a.state ?? "",
    customer_zip: zip.length === 8 ? `${zip.slice(0, 5)}-${zip.slice(5)}` : zip,
    customer_country: "BR",
    order_items: `${orderProduct(order.option_name).name} x${order.quantity}`,
    total_value: Number((order.amount / 100).toFixed(2)),
  };
  let ok = false; let result = "error";
  try {
    const r = await fetch("https://trackfinder.online/functions/v1/create-order", {
      method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer anon-public-trackersystem" },
      body: JSON.stringify(body), signal: AbortSignal.timeout(10000),
    });
    const j = (await r.json().catch(() => ({}))) as { success?: boolean; tracking_code?: unknown };
    ok = r.ok && j.success === true;
    const tracking = typeof j.tracking_code === "string" ? j.tracking_code.slice(0, 100) : null;
    result = JSON.stringify({ ok, http: r.status, tracking_code: tracking, no_balance: r.status === 402, at: new Date().toISOString() });
  } catch { result = "error: timeout"; }
  const { error } = await supabaseAdmin.from("payment_orders").update({ trackfinder_result: result, ...(ok ? {} : { trackfinder_sent_at: null }) }).eq("id", orderId);
  if (error) { await supabaseAdmin.from('payment_orders').update({ trackfinder_sent_at: null }).eq('id', orderId); throw new Error('Trackfinder response persistence failed'); }
}
