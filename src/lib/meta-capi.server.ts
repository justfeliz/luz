import { SITE_ORIGIN } from "@/lib/site-origin";
import { META_PIXEL_ID } from "./meta-pixel";
import { paidEventId } from "./tiktok-diagnostic";
import { orderProduct } from "./order-product";
// Server-side Purchase for approved orders; Meta deduplicates by event_id with the browser Pixel.
export async function reportMetaPurchase(orderId: string) {
  const token = process.env["META_CAPI_TOKEN"]; if (!token || !META_PIXEL_ID) return;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: order } = await supabaseAdmin.from("payment_orders").select("id,amount,quantity,paid_at,option_name,lead_id,status").eq("id", orderId).maybeSingle();
  if (!order || order.status !== "approved" || !order.paid_at) return;
  const { data: lead } = order.lead_id ? await supabaseAdmin.from("leads").select("user_agent,ip,landing").eq("id", order.lead_id).maybeSingle() : { data: null };
  const product = orderProduct(order.option_name ?? "Capacete");
  const body = { data: [{
    event_name: "Purchase", event_time: Math.floor(+new Date(order.paid_at) / 1000), event_id: paidEventId(order.id), action_source: "website",
    event_source_url: `${SITE_ORIGIN}${(lead?.landing ?? "/").split("?")[0]}`,
    user_data: { ...(lead?.ip ? { client_ip_address: lead.ip } : {}), ...(lead?.user_agent ? { client_user_agent: lead.user_agent } : {}) },
    custom_data: { currency: "BRL", value: Number((order.amount / 100).toFixed(2)), content_type: "product", content_ids: [product.contentId], num_items: order.quantity },
  }] };
  await fetch(`https://graph.facebook.com/v21.0/${META_PIXEL_ID}/events?access_token=${encodeURIComponent(token)}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(10000) }).catch(() => {});
}
