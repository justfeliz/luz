import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

// First-run setup: open only while no admin exists, then closes permanently.
async function adminExists() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { count, error } = await supabaseAdmin
    .from("user_roles").select("id", { count: "exact", head: true }).eq("role", "admin");
  if (error) throw new Error("Não foi possível verificar o acesso.");
  return (count ?? 0) > 0;
}

export const getAdminSetupState = createServerFn({ method: "POST" })
  .inputValidator((input: { test?: boolean }) => input ?? {})
  .handler(async (): Promise<{ setupOpen: boolean }> => ({ setupOpen: !(await adminExists()) }));

export const setupFirstAdmin = createServerFn({ method: "POST" })
  .inputValidator((input: { email: string; password: string }) =>
    z.object({ email: z.string().trim().email().max(255), password: z.string().min(8).max(128) }).parse(input))
  .handler(async ({ data }): Promise<{ ok: true }> => {
    if (await adminExists()) throw new Error("O painel já tem um administrador.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: created, error } = await supabaseAdmin.auth.admin.createUser({
      email: data.email, password: data.password, email_confirm: true,
    });
    if (error || !created.user) throw new Error("Não foi possível criar a conta.");
    const { error: roleError } = await supabaseAdmin.from("user_roles").insert({ user_id: created.user.id, role: "admin" });
    if (roleError) {
      await supabaseAdmin.auth.admin.deleteUser(created.user.id);
      throw new Error("Não foi possível criar a conta.");
    }
    return { ok: true };
  });
