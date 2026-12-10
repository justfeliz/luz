import { orderProduct } from './order-product';
// Sends one Pushcut notification per authoritatively approved order (atomic claim, released on failure).
export async function notifyPushcut(orderId: string) {
  const url = process.env["PUSHCUT_APPROVED_URL"];
  if (!url) return;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: order } = await (supabaseAdmin.from("payment_orders") as any)
    .update({ pushcut_sent_at: new Date().toISOString() })
    .eq("id", orderId).eq("status", "approved").not("paid_at", "is", null).is("pushcut_sent_at", null)
    .select("id,amount,quantity,option_name").maybeSingle();
  if (!order) return;
  const valor = (order.amount / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  let ok = false;
  try {
    const r = await fetch(url, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: `Venda aprovada ✅ ${valor}`, text: `${orderProduct(order.option_name).name} x${order.quantity}` }),
      signal: AbortSignal.timeout(10000),
    });
    ok = r.ok;
  } catch { ok = false; }
  if (!ok) await (supabaseAdmin.from("payment_orders") as any).update({ pushcut_sent_at: null }).eq("id", orderId);
}
