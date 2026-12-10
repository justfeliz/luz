import { SITE_ORIGIN } from "@/lib/site-origin";
import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { gatewayFeeSchema } from "@/lib/gateway-fees";

const WEBHOOK = `${SITE_ORIGIN}/api/public/pixnerva/webhook`;

// Admin-only overview of payment integrations. Never returns secret values.
export const getIntegrations = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { test?: boolean; gateway?: string | undefined; testTikTok?: boolean }) => input ?? {})
  .handler(async ({ data, context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (!isAdmin) throw new Error("Forbidden");
    const g = await import("./gateways.server");
    const active = await g.activeGateway();
    const testGateway = data.test ? g.asGateway(data.gateway ?? active) : null;
    let test: { ok: boolean; message: string } | null = null;
    if (testGateway) {
      const key = g.gatewayKey(testGateway);
      if (!key) test = { ok: false, message: "Chave do gateway não cadastrada." };
      else {
        try {
          if (testGateway === 'fruitfy') {
            const accepted = await (await import('./fruitfy.server')).probeFruitfy(key);
            test = accepted
              ? { ok: true, message: 'FruitFy aceitou a conexão. Nenhuma cobrança foi gerada.' }
              : { ok: false, message: 'Não foi possível validar a conexão FruitFy.' };
          } else {
          // Harmless authenticated reads: prove the key is accepted without creating a charge.
          const r = testGateway === "elevypay"
            ? await (await import('./elevypay.server')).probeElevypay(key)
            : testGateway === "riccopay"
            ? await fetch("https://adquirente.riccopay.app/api/v1/charges/ch_connection_probe", { headers: { Authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(15000) })
            : testGateway === "lulapay"
            ? await fetch("https://lulapay.onrender.com/api/v1/conta.php", { headers: { Authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(20000) })
            : testGateway === "goatpay"
            ? await fetch(`https://api.goatpayments.com.br/api/public/v1/products?api_token=${encodeURIComponent(key)}`, { signal: AbortSignal.timeout(15000) })
            : testGateway === "kirvuspay"
            ? await fetch("https://app.kirvuspay.com.br/api/v1/gateway/transactions?id=00000000", { headers: { "x-public-key": key.split(":")[0]!, "x-secret-key": key.slice(key.indexOf(":") + 1) }, signal: AbortSignal.timeout(15000) })
            : testGateway === "freepay"
            ? await fetch("https://api.freepaybrasil.com/v1/company", { headers: { Authorization: `Basic ${key}` }, signal: AbortSignal.timeout(15000) })
            : testGateway !== "flevopag"
            ? await fetch(`${testGateway === "sagacepay" ? "https://sagacepay.com/api" : "https://pixnerva.com.br/api"}/sales/00000000-0000-4000-8000-000000000000`, { headers: { "x-api-key": key }, signal: AbortSignal.timeout(15000) })
            : await fetch("https://pagamento-processador.org.ua/api/v1/seller", { headers: { "X-API-Key": key }, signal: AbortSignal.timeout(15000) });
          const okStatus = testGateway === "flevopag" || testGateway === "freepay" || testGateway === "goatpay" || testGateway === "elevypay" || testGateway === "lulapay" ? 200 : 404;
          test = r.status === 401 || r.status === 403
            ? { ok: false, message: "A chave foi recusada pelo provedor." }
            : r.status === okStatus ? { ok: true, message: "Chave aceita pelo provedor. A geração de Pix deve ser conferida na loja." }
            : { ok: false, message: `Resposta inesperada do provedor (HTTP ${r.status}).` };
          }
        } catch {
          test = { ok: false, message: "Não foi possível falar com o provedor." };
        }
      }
    }
    let tiktokTest: { ok: boolean; message: string } | null = null;
    if (data.testTikTok) {
      const token = process.env["TIKTOK_ACCESS_TOKEN"]; const pixel = process.env["TIKTOK_PIXEL_ID"]?.trim();
      if (!token || !pixel) tiktokTest = { ok: false, message: "Pixel ou chave do TikTok não cadastrados." };
      else {
        try {
          // Call with no events: validates pixel + key without creating any conversion.
          const r = await fetch("https://business-api.tiktok.com/open_api/v1.3/event/track/", {
            method: "POST", headers: { "Access-Token": token, "Content-Type": "application/json" },
            body: JSON.stringify({ event_source: "web", event_source_id: pixel, data: [] }), signal: AbortSignal.timeout(15000),
          });
          const j = (await r.json().catch(() => ({}))) as { code?: number; message?: string };
          tiktokTest = (j.code === 0 || (j.code === 40002 && /number of events/i.test(String(j.message ?? ''))))
            ? { ok: true, message: "Chave e Pixel aceitos pelo TikTok. Nenhum evento foi enviado." }
            : { ok: false, message: `TikTok recusou (HTTP ${r.status}, código ${j.code ?? "?"}).` };
        } catch { tiktokTest = { ok: false, message: "Não foi possível falar com o TikTok." }; }
      }
    }
    return {
      tiktokTest,
      pix: { configured: !!g.gatewayKey(active), webhook: WEBHOOK, active, gateways: (Object.keys(g.GATEWAYS) as Array<keyof typeof g.GATEWAYS>).map(id => ({ id, name: g.GATEWAYS[id].name, configured: !!g.gatewayKey(id) })) },
      tiktok: { pixel: !!process.env["TIKTOK_PIXEL_ID"], token: !!process.env["TIKTOK_ACCESS_TOKEN"] },
      test,
    };
  });

// Compatibility endpoint: diagnostics must never create synthetic live purchases.
export const sendTikTokProbeEvents = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (!isAdmin) throw new Error("Forbidden");
    return [{ event: "-", ok: false, message: "Envio fictício desativado. Use o teste de chave ou o modo oficial Testar eventos do TikTok." }];
  });

// Admin-only switch of the gateway used for new orders; existing orders keep their own gateway.
export const setActiveGateway = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { gateway: string }) => {
    if (!['pixnerva', 'flevopag', 'sagacepay', 'freepay', 'kirvuspay', 'goatpay', 'lulapay', 'riccopay', 'fruitfy', 'elevypay'].includes(input.gateway)) throw new Error('Gateway inválido.');
    return input;
  })
  .handler(async ({ data, context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (!isAdmin) throw new Error("Forbidden");
    const g = await import("./gateways.server");
    const gateway = g.asGateway(data.gateway);
    if (!g.gatewayKey(gateway)) return { ok: false, message: "Cadastre as credenciais deste gateway antes de ativá-lo." };
    const { error } = await context.supabase.from("payment_settings").update({ active_gateway: data.gateway, updated_at: new Date().toISOString() }).eq("id", 1);
    if (error) return { ok: false, message: "Não foi possível trocar o gateway." };
    return { ok: true, message: `${g.GATEWAYS[gateway].name} ativado para novos pedidos.` };
  });

// Admin-only gateway fees (percent + fixed per paid sale), used for net revenue sent to UTMify.
export const getGatewayFees = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (!isAdmin) throw new Error("Forbidden");
    const { data, error } = await context.supabase.from("payment_settings").select("gateway_fees").eq("id", 1).maybeSingle();
    if (error) throw new Error("Não foi possível ler as taxas.");
    const { parseGatewayFees } = await import("./gateway-fees");
    return parseGatewayFees(data?.gateway_fees);
  });

export const saveGatewayFee = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => {
    return z.object({ gateway: z.string().regex(/^[a-z]{2,20}$/), fee: gatewayFeeSchema }).parse(input);
  })
  .handler(async ({ data, context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (!isAdmin) throw new Error("Forbidden");
    const { parseGatewayFees } = await import("./gateway-fees");
    const { data: row, error } = await context.supabase.from("payment_settings").select("gateway_fees").eq("id", 1).maybeSingle();
    if (error) throw new Error("Não foi possível ler as taxas.");
    const fees = { ...parseGatewayFees(row?.gateway_fees), [data.gateway]: data.fee };
    const { error: e2 } = await context.supabase.from("payment_settings").update({ gateway_fees: fees, updated_at: new Date().toISOString() }).eq("id", 1);
    if (e2) throw new Error("Não foi possível salvar a taxa.");
    return fees;
  });
