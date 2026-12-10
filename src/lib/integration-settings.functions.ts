import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { INTEGRATION_KEYS, isIntegrationKey, ACTIVE_TRACKER_KEY, isTrackerChoice } from "./integration-settings";

async function assertAdmin(context: { supabase: any; userId: string }) {
  const { data } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
  if (!data) throw new Error("Forbidden");
}

export const listIntegrationSettings = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const s = await import("./integration-settings.server");
    const rows = await s.panelOverrides();
    return INTEGRATION_KEYS.map(({ key }) => {
      const row = rows.find(r => r.key === key);
      return { key, panel: !!row, updatedAt: row?.updated_at ?? null, secret: s.hasProjectSecret(key) };
    });
  });

export const saveIntegrationSetting = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ key: z.string().refine(isIntegrationKey), value: z.string().trim().max(2000) }).parse(d))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const q = data.value
      ? supabaseAdmin.from("integration_settings").upsert({ key: data.key, value: data.value, updated_at: new Date().toISOString() })
      : supabaseAdmin.from("integration_settings").delete().eq("key", data.key);
    const { error } = await q;
    if (error) throw new Error("Não foi possível salvar.");
    (await import("./integration-settings.server")).invalidateIntegrationSettings();
    return { ok: true };
  });

export const getActiveTracker = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin.from("integration_settings").select("value").eq("key", ACTIVE_TRACKER_KEY).maybeSingle();
    if (error) throw new Error("Não foi possível consultar o rastreio ativo.");
    return { active: isTrackerChoice(data?.value) ? data.value : "ambos" };
  });

export const setActiveTracker = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ active: z.string().refine(isTrackerChoice) }).parse(d))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("integration_settings").upsert({ key: ACTIVE_TRACKER_KEY, value: data.active, updated_at: new Date().toISOString() });
    if (error) throw new Error("Não foi possível salvar.");
    (await import("./integration-settings.server")).invalidateIntegrationSettings();
    return { ok: true };
  });
