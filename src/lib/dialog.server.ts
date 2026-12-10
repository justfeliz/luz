import { trackerEnabled } from './integration-settings';
import { brazilPhone } from './customer-matching';
import { orderProduct } from './order-product';
// Sends each authoritatively paid order to Dialog (tracking sent to the customer) exactly once; claim released on failure for retry.
export async function reportDialog(orderId: string) {
  const url = process.env["DIALOG_WEBHOOK_URL"];
  if (!url || !trackerEnabled(process.env["ACTIVE_TRACKER"], 'dialog')) return;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: order } = await supabaseAdmin.from("payment_orders").update({ dialog_sent_at: new Date().toISOString() })
    .eq("id", orderId).eq("status", "approved").not("paid_at", "is", null).is("dialog_sent_at", null)
    .select("id,amount,quantity,option_name,customer,address").maybeSingle();
  if (!order) return;
  const c = (order.customer ?? {}) as { name?: string; email?: string; phone?: string; document?: string; cpf?: string };
  const a = (order.address ?? {}) as { street?: string; number?: string; complement?: string; neighborhood?: string; city?: string; state?: string; zipcode?: string };
  const phone = brazilPhone(c.phone);
  const amount = Number((order.amount / 100).toFixed(2));
  const body = {
    order_id: order.id,
    status: "paid",
    customer: { name: c.name ?? "", email: c.email ?? "", phone: phone ?? (c.phone ?? "").replace(/\D/g, ""), cpf: (c.document ?? c.cpf ?? "").replace(/\D/g, "") },
    address: { street: [a.street, a.number, a.complement, a.neighborhood].filter(Boolean).join(", "), city: a.city ?? "", state: a.state ?? "", zip: (a.zipcode ?? "").replace(/\D/g, "") },
    products: [{ name: orderProduct(order.option_name).name, quantity: order.quantity, price: Number((amount / Math.max(1, order.quantity)).toFixed(2)) }],
    amount,
    store_name: "Luzevela",
  };
  let ok = false; let result = "error";
  try {
    const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(10000) });
    const text = (await r.text().catch(() => "")).slice(0, 300);
    ok = r.ok;
    result = JSON.stringify({ ok, http: r.status, body: text, at: new Date().toISOString() });
  } catch { result = "error: timeout"; }
  await supabaseAdmin.from("payment_orders").update({ dialog_result: result, ...(ok ? {} : { dialog_sent_at: null }) }).eq("id", orderId);
}
