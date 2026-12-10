import { createFileRoute, useNavigate, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getAdminSetupState, setupFirstAdmin } from "@/lib/admin-bootstrap.functions";

export const Route = createFileRoute("/admin/login")({
  head: () => ({ meta: [
    { title: "Entrar no painel — Luzevela" },
    { name: "description", content: "Acesso restrito ao painel administrativo Luzevela." },
    { property: "og:title", content: "Painel Luzevela" },
    { property: "og:description", content: "Acesso restrito do administrador." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex" },
  ] }),
  component: AdminLogin,
});

function AdminLogin() {
  const nav = useNavigate();
  const router = useRouter();
  const getSetupState = useServerFn(getAdminSetupState);
  const createAdmin = useServerFn(setupFirstAdmin);
  const [selectedMode, setMode] = useState<"entrar" | "criar" | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const setup = useQuery({
    queryKey: ["admin-setup-state"],
    queryFn: () => getSetupState({ data: {} }),
    staleTime: 60_000,
  });

  const setupOpen = setup.data?.setupOpen === true;
  const mode = selectedMode ?? (setupOpen ? "criar" : "entrar");

  async function openPanel() {
    await router.invalidate();
    await nav({ to: "/admin", replace: true });
  }

  function loginMessage(err: unknown) {
    const message = err instanceof Error ? err.message : "Não foi possível entrar.";
    if (/invalid login credentials/i.test(message)) {
      return setupOpen
        ? "Você ainda precisa criar sua conta de administrador com e-mail e uma senha nova."
        : "E-mail ou senha incorretos. Confira os dados e tente novamente.";
    }
    if (/email not confirmed/i.test(message)) return "Confirme seu e-mail antes de entrar.";
    return message;
  }

  async function enter(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMsg("");
    try {
      const { data: auth, error } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password: password.trim() });
      if (error) throw error;
      const { data: ok, error: roleError } = await supabase.rpc("has_role", { _user_id: auth.user.id, _role: "admin" });
      if (roleError) throw new Error("Não foi possível verificar seu acesso. Tente novamente.");
      if (!ok) { await supabase.auth.signOut(); setMsg("Esta conta não tem acesso de administrador."); return; }
      await openPanel();
    } catch (err) {
      setMsg(loginMessage(err));
    } finally { setBusy(false); }
  }

  async function create(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMsg("");
    try {
      if (password !== confirm) throw new Error("As senhas não conferem.");
      await createAdmin({ data: { email, password } });
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      await openPanel();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "Não foi possível criar a conta.");
    } finally { setBusy(false); }
  }

  return (
    <main className="flex min-h-screen items-center justify-center dark bg-background p-4 text-foreground">
      <div className="w-full max-w-sm space-y-4 rounded-xl border bg-background p-6 shadow-sm">
        <div>
          <h1 className="text-xl font-bold">Painel Luzevela</h1>
          <p className="text-sm text-muted-foreground">
            {setup.isPending ? "Verificando acesso..." : mode === "entrar" ? "Entre com sua conta de administrador." : "Crie a conta que vai administrar a loja."}
          </p>
        </div>

        {setup.isError && <p role="alert" className="text-sm text-destructive">Não foi possível verificar o acesso agora. Tente novamente.</p>}

        {mode === "entrar" ? (
          <form onSubmit={enter} className="space-y-4">
            <Input type="email" required placeholder="E-mail" value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" autoCapitalize="none" autoCorrect="off" />
            <Input type="password" required minLength={8} placeholder="Senha (mín. 8)" value={password} onChange={e => setPassword(e.target.value)} autoComplete="current-password" />
            {msg && <p role="alert" className="text-sm text-destructive">{msg}</p>}
            <Button type="submit" className="w-full" disabled={busy || setup.isPending}>{busy ? "Aguarde..." : "Entrar"}</Button>
          </form>
        ) : (
          <form onSubmit={create} className="space-y-4">
            <Input type="email" required placeholder="Seu e-mail" value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" />
            <Input type="password" required minLength={8} placeholder="Senha nova (mín. 8)" value={password} onChange={e => setPassword(e.target.value)} autoComplete="new-password" />
            <Input type="password" required minLength={8} placeholder="Repita a senha" value={confirm} onChange={e => setConfirm(e.target.value)} autoComplete="new-password" />
            <p className="text-xs text-muted-foreground">
              Guarde esta senha com cuidado — ela é a chave de acesso à loja inteira.
            </p>
            {msg && <p role="alert" className="text-sm text-destructive">{msg}</p>}
            <Button type="submit" className="w-full" disabled={busy}>{busy ? "Criando..." : "Criar conta e entrar"}</Button>
          </form>
        )}

        {setupOpen && (
          <Button
            type="button"
            variant="unstyled"
            size="unstyled"
            disabled={busy}
            onClick={() => { setMsg(""); setMode(mode === "entrar" ? "criar" : "entrar"); }}
            className="w-full text-center text-sm underline underline-offset-4 text-muted-foreground hover:text-foreground"
          >
            {mode === "entrar" ? "Ainda não tenho conta — criar a conta do administrador" : "Já tenho conta — entrar"}
          </Button>
        )}

        {setupOpen && mode === "criar" && (
          <p className="text-xs text-muted-foreground">
            O painel ainda não tem administrador. A primeira conta criada aqui vira a administradora e, depois disso,
            novas contas só podem ser adicionadas de dentro do painel.
          </p>
        )}
      </div>
    </main>
  );
}
