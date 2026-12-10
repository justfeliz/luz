import { AdminIntegrationKeys } from "@/components/admin-integration-keys";
import { AdminTrackerChoice } from "@/components/admin-tracker-choice";
import type React from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ChartNoAxesCombined, PackageCheck, UsersRound, Music2, WalletCards, Plug, TrendingUp, Filter, FileCheck } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { getIntegrations, setActiveGateway } from "@/lib/admin.functions";
import { brasiliaDate, brasiliaMidnight, periodStart, isInPeriod } from "@/lib/admin-period";
const AdminPixelPanel = lazy(() => import('@/components/admin-pixel-panel').then(m => ({ default: m.AdminPixelPanel })));
import { AdminCheckoutFailures } from '@/components/admin-checkout-failures';
import { AdminPixAttempts } from '@/components/admin-pix-attempts';
import { AdminGatewayPixTest } from '@/components/admin-gateway-pix-test';
import { GatewayFeeFields } from '@/components/admin-gateway-fees';
import { AdminDivergence } from '@/components/admin-divergence';
import { TriangleAlert, LayoutDashboard, Funnel, Trophy, ShoppingBag, ReceiptText, Radio, Target, Landmark, ShieldAlert, Activity, Link2 } from 'lucide-react';
import { readAdminHistory } from '@/lib/admin-pagination';
import { AdminOrderContact } from '@/components/admin-order-contact';
import { AdminOrderWhatsApp } from '@/components/admin-order-whatsapp';
import { AdminMarkPaid } from '@/components/admin-mark-paid';
import { AdminReceiptsPanel } from '@/components/admin-receipts-panel';
import { AdminLinkGenerator } from '@/components/admin-link-generator';
import { addonsSchema, addonNames, extraHelmetsDescription } from '@/lib/checkout-rules';
import { helmetImageFor, productImage } from '@/lib/product-images';
import { elapsedLeadSeconds, formatLeadDuration, isLeadOnline, leadSeenAt } from '@/lib/lead-time';
import { paidProductSales } from '@/lib/admin-product-sales';
import { orderProduct } from '@/lib/order-product';
import { useVisibleClock } from '@/hooks/use-visible-clock';
import { adminPage } from '@/lib/admin-page';
import { addonImage } from '@/lib/addon-catalog';
const SalesCharts = lazy(() => import('@/components/admin-sales-charts').then(m => ({ default: m.SalesCharts })));
const addonDescription = (items: unknown) => { const parsed = addonsSchema.safeParse(items ?? []); return parsed.success ? parsed.data.map(item => `${addonNames[item.id]}${item.id === 'jacket' ? ` · ${item.size}` : ''}`).join('; ') : ''; };
const PENDING_STATUSES = ['pending', 'processing', 'under_review'];

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({ meta: [
    { title: "Painel administrativo — Luzevela" },
    { name: "description", content: "Pedidos e vendas da loja Luzevela." },
    { property: "og:title", content: "Painel administrativo Luzevela" },
    { property: "og:description", content: "Pedidos e vendas da loja." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex" },
  ], links: [
    { rel: "preconnect", href: "https://fonts.googleapis.com" },
    { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
    { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Urbanist:wght@400;500;600;700;800&display=swap" },
  ] }),
  component: AdminPage,
});

type Order = {
  id: string; created_at: string; amount: number; status: string; fulfillment_status: string;
  option_name: string; quantity: number; shipping: string; provider_id: string | null; pix_code: string | null; expires_at: string | null;
  tiktok_sent_at: string | null; tiktok_result: string | null;
  paid_at: string | null;
  lead_id?: string | null;
  addons: unknown;
  extra_helmets?: unknown;
  customer: { name?: string; email?: string; phone?: string; document?: string };
  address: { street?: string; number?: string; complement?: string; neighborhood?: string; city?: string; state?: string; zipcode?: string };
};

const PAY: Record<string, string> = { approved: "Pago", pending: "Aguardando pagamento", processing: "Processando", under_review: "Em análise", failed: "Falhou", refunded: "Reembolsado", chargeback: "Contestado" };
const PAYC: Record<string, string> = { approved: "green", pending: "amber", processing: "blue", under_review: "violet", failed: "red", refunded: "pink", chargeback: "red" };
const FUL = [["aguardando", "Aguardando"], ["preparacao", "Em preparação"], ["enviado", "Enviado"], ["entregue", "Entregue"], ["cancelado", "Cancelado"]] as const;
const brl = (cents: number) => (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const PAGE = 20;
const LEAD: Record<string, string> = { visitou: "Visitou a loja", checkout: "Abriu o checkout", endereco: "Preencheu dados", pix: "Gerou Pix" };

function AdminPage() {
  const nav = useNavigate();
  const qc = useQueryClient();
  const [tab, setTab] = useState<"dash" | "funil" | "ranking" | "pedidos" | "leads" | "pixel" | "gateway" | "links" | "comprovantes" | "falhas" | "pixlog">("dash");
  const { data: leads = [], refetch: refetchLeads, error: leadsError, isLoading: leadsLoading } = useQuery({
    queryKey: ["admin-leads"],
    queryFn: () => readAdminHistory((from, to, withCount) => supabase.from("leads")
      .select("*", withCount ? { count: "exact" } : undefined).order("created_at", { ascending: false })
      .order("id", { ascending: false }).range(from, to)),
    refetchOnWindowFocus: false,
  });
  useEffect(() => {
    // Merge each live change into the cached list instead of re-reading the whole history on every heartbeat.
    const ch = supabase.channel(`leads-live-${Math.random().toString(36).slice(2)}`).on("postgres_changes", { event: "*", schema: "public", table: "leads" }, (p) => {
      const row = p.new as { id: string } | null;
      if (!row?.id) return;
      qc.setQueryData<Array<{ id: string }>>(["admin-leads"], (prev = []) => {
        const i = prev.findIndex(l => l.id === row.id);
        if (i < 0) return [row as { id: string }, ...prev];
        const next = prev.slice(); next[i] = { ...prev[i], ...row }; return next;
      });
    }).subscribe((status) => { if (status === "SUBSCRIBED") void refetchLeads(); });
    // Safety net: re-read visitors seen in the last 2 minutes every 5s, so the live list stays correct even if the realtime connection drops.
    const merge = (rows: Array<{ id: string }>) => qc.setQueryData<Array<{ id: string }>>(["admin-leads"], (prev = []) => {
      const map = new Map(prev.map(l => [l.id, l]));
      const fresh = rows.filter(r => !map.has(r.id));
      for (const r of rows) if (map.has(r.id)) map.set(r.id, { ...map.get(r.id), ...r });
      return [...fresh, ...prev.map(l => map.get(l.id) ?? l)];
    });
    const recent = window.setInterval(async () => {
      if (document.visibilityState !== "visible") return;
      const { data } = await supabase.from("leads").select("*").gte("seen_at", new Date(Date.now() - 120000).toISOString()).limit(1000);
      if (data) merge(data);
    }, 5000);
    const full = window.setInterval(() => { if (document.visibilityState === 'visible') void refetchLeads(); }, 600000);
    return () => { window.clearInterval(full); window.clearInterval(recent); void supabase.removeChannel(ch); };
  }, [refetchLeads, qc]);
  const integrationsFn = useServerFn(getIntegrations);
  const integ = useQuery({ queryKey: ["admin-integrations"], queryFn: () => integrationsFn({ data: {} }), enabled: tab === "gateway" || tab === "pixel" });
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [ttTesting, setTtTesting] = useState(false);
  const [ttResult, setTtResult] = useState<{ ok: boolean; message: string } | null>(null);
  async function runTikTokTest() {
    setTtTesting(true); setTtResult(null);
    try { setTtResult((await integrationsFn({ data: { testTikTok: true } })).tiktokTest); }
    catch { setTtResult({ ok: false, message: "Falha ao testar." }); }
    finally { setTtTesting(false); }
  }
  const setGatewayFn = useServerFn(setActiveGateway);
  const [switching, setSwitching] = useState(false);
  async function activate(gateway: string) {
    setSwitching(true); setTestResult(null);
    try { setTestResult(await setGatewayFn({ data: { gateway } })); await integ.refetch(); }
    catch { setTestResult({ ok: false, message: "Falha ao trocar o gateway." }); }
    finally { setSwitching(false); }
  }
  async function runTest(gateway?: string) {
    setTesting(true); setTestResult(null);
    try { setTestResult((await integrationsFn({ data: { test: true, gateway } })).test); }
    catch { setTestResult({ ok: false, message: "Falha ao testar." }); }
    finally { setTesting(false); }
  }
  const [days, setDays] = useState(1);
  // Only the live visitor tab needs second-by-second timers; totals still update through live data.
  const clock = useVisibleClock(tab === 'leads' ? 1000 : 60000);
  const startToday = brasiliaMidnight(clock);
  const startPeriod = periodStart(clock, days);
  const [q, setQ] = useState(""); const [st, setSt] = useState(""); const [from, setFrom] = useState(""); const [to, setTo] = useState("");
  const [page, setPage] = useState(0);
  const [open, setOpen] = useState<Order | null>(null);

  const { data: orders = [], isLoading, error } = useQuery({
    queryKey: ["admin-orders"],
    queryFn: () => readAdminHistory((from, to, withCount) => supabase.from("payment_orders")
      .select("id,created_at,amount,status,fulfillment_status,option_name,quantity,shipping,addons,extra_helmets,provider_id,customer,address,pix_code,expires_at,tiktok_sent_at,tiktok_result,paid_at,lead_id", withCount ? { count: "exact" } : undefined)
      .order("created_at", { ascending: false }).order("id", { ascending: false })
      .range(from, to)) as unknown as Promise<Order[]>,
    refetchInterval: 120000,
  });
  const { data: receiptRows = [] } = useQuery({
    queryKey: ["admin-receipt-orders"],
    queryFn: () => readAdminHistory((from, to, withCount) => supabase.from("payment_receipt_requests")
      .select("id,order_id", withCount ? { count: "exact" } : undefined).not("uploaded_at", "is", null)
      .order("id", { ascending: true }).range(from, to)),
    refetchInterval: 30000,
  });
  const receiptOrders = useMemo(() => new Set(receiptRows.map(r => r.order_id)), [receiptRows]);
  useEffect(() => {
    const ch = supabase.channel(`orders-live-${Math.random().toString(36).slice(2)}`).on("postgres_changes", { event: "*", schema: "public", table: "payment_orders" }, (p) => {
      // Merge the changed order directly so the panel updates instantly without re-reading all history.
      const row = p.new as Order | null;
      if (!row?.id) { void qc.invalidateQueries({ queryKey: ["admin-orders"] }); return; }
      qc.setQueryData<Order[]>(["admin-orders"], (prev = []) => {
        const i = prev.findIndex(o => o.id === row.id);
        if (i < 0) return [row, ...prev];
        const next = prev.slice(); next[i] = { ...prev[i], ...row }; return next;
      });
    }).subscribe();
    return () => { void supabase.removeChannel(ch); };
  }, [qc]);

  const stats = useMemo(() => {
    const now = clock, span = days * 864e5;
    // Periods start at midnight Brasília time (UTC-3), so "Hoje" resets every day at 00:00.
    const start = startToday - (days - 1) * 864e5;
    const calc = (start: number, end: number) => {
      const list = orders.filter(o => { const t = +new Date(o.created_at); return t >= start && t < end; });
      const paid = orders.filter(o => o.status === "approved" && isInPeriod(o.paid_at ?? o.created_at, start, end));
      const revenue = paid.reduce((s, o) => s + o.amount, 0);
      const paidFromOrders = list.filter(o => o.status === 'approved').length;
      return { total: list.length, paid: paid.length, pending: list.filter(o => o.status === "pending").length,
        canceled: list.filter(o => ["failed", "refunded", "chargeback"].includes(o.status) || o.fulfillment_status === "cancelado").length,
        revenue, ticket: paid.length ? revenue / paid.length : 0, conv: list.length ? (paidFromOrders / list.length) * 100 : 0, paidList: paid };
    };
    return { cur: calc(start, now + 1), prev: calc(start - span, start) };
  }, [orders, days, startToday, clock]);

  const byProduct = useMemo(() => paidProductSales(stats.cur.paidList), [stats]);

  const filtered = useMemo(() => orders.filter(o => {
    const s = q.trim().toLowerCase();
    if (s && ![o.id, o.customer?.name, o.customer?.email, o.customer?.phone, o.provider_id].some(v => v?.toLowerCase().includes(s))) return false;
    if (st && o.status !== st && o.fulfillment_status !== st) return false;
    const date = brasiliaDate(o.created_at);
    if (!from && !to && !isInPeriod(o.created_at, startPeriod, clock + 1)) return false;
    if (from && date < from) return false;
    if (to && date > to) return false;
    return true;
  }), [orders, q, st, from, to, startPeriod, clock]);
  const paging = adminPage(page, filtered.length, PAGE);
  const pages = paging.pages;
  const shown = filtered.slice(paging.start, paging.end);

  async function setFulfillment(o: Order, value: string) {
    const { error } = await supabase.from("payment_orders").update({ fulfillment_status: value, updated_at: new Date().toISOString() }).eq("id", o.id);
    if (error) { alert("Não foi possível salvar."); return; }
    setOpen({ ...o, fulfillment_status: value });
    qc.invalidateQueries({ queryKey: ["admin-orders"] });
  }

  function exportCsv() {
    const head = ["pedido", "data", "cliente", "email", "telefone", "produto", "qtd", "frete", "total", "pagamento", "status_pedido", "transacao", "adicionais"];
    const rows = filtered.map(o => [o.id, new Date(o.created_at).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" }), o.customer?.name, o.customer?.email, o.customer?.phone, o.option_name, o.quantity, o.shipping, (o.amount / 100).toFixed(2), PAY[o.status] ?? o.status, o.fulfillment_status, o.provider_id ?? "", addonDescription(o.addons), extraHelmetsDescription(o.extra_helmets)]);
    const csv = [head, ...rows].map(r => r.map(v => `"${String(v ?? "").replace(/^([=+\-@\t\r])/, "'$1").replace(/"/g, '""')}"`).join(";")).join("\n");
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv" })); a.download = "pedidos.csv"; a.click();
  }

  async function signOut() {
    await qc.cancelQueries(); qc.clear(); await supabase.auth.signOut(); nav({ to: "/admin/login", replace: true });
  }

  const delta = (a: number, b: number) => (b ? `${a >= b ? "+" : ""}${(((a - b) / b) * 100).toFixed(0)}% vs período anterior` : "sem dados anteriores");
  const c = stats.cur, p = stats.prev;

  const TABS = [["dash", "Vendas"], ["leads", "Leads ao vivo"], ["pedidos", "Pedidos"], ["funil", "Funil"], ["ranking", "Ranking"], ["comprovantes", "Comprovantes"], ["pixel", "TikTok Pixel"], ["gateway", "Gateway"], ["links", "Parâmetros"], ["pixlog", "Pix · Tentativas"], ["falhas", "Falhas"]] as const;
  const ICON = { dash: LayoutDashboard, funil: Funnel, ranking: Trophy, pedidos: ShoppingBag, comprovantes: ReceiptText, leads: Radio, pixel: Target, gateway: Landmark, links: Link2, pixlog: Activity, falhas: ShieldAlert } as const;
  const daily = useMemo(() => {
    const n = Math.min(days, 14), out: { d: string; v: number }[] = [];
    for (let i = n - 1; i >= 0; i--) { const dt = new Date(startToday - i * 864e5); const key = brasiliaDate(dt.getTime()); out.push({ d: dt.toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit" }), v: orders.filter(o => o.status === "approved" && brasiliaDate(o.paid_at ?? o.created_at) === key).reduce((a, o) => a + o.amount, 0) }); }
    return out;
  }, [orders, days, startToday]);
  const maxDaily = Math.max(1, ...daily.map(x => x.v));
  const [chartDate, setChartDate] = useState<string | null>(null);
  const selectedDay = daily.find(x => x.d === chartDate) ?? daily.at(-1);
  useEffect(() => { setPage(0); setChartDate(null); }, [startToday, days]);
  const periodLeads = leads.filter(l => isInPeriod(l.created_at, startPeriod, clock + 1));
  const funnel = (["visitou", "checkout", "endereco", "pix"] as const).map((k, i) => ({ k, n: periodLeads.filter(l => ["visitou", "checkout", "endereco", "pix"].indexOf(l.status) >= i).length }));
  const FC = ["blue", "cyan", "amber", "green"] as const;

  return (
    <div className="dark admin-black min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-10 border-b bg-background">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 px-3 py-3 sm:flex sm:justify-between sm:px-4">
          <h1 className="admin-brand min-w-0 truncate text-lg font-extrabold"><span>Luzevela</span></h1>
          <Button size="sm" variant="outline" onClick={signOut}>Sair</Button>
        </div>
        <nav aria-label="Seções do painel" className="admin-nav flex gap-1 overflow-x-auto px-3 py-2 sm:px-4">
          {TABS.map(([k, v]) => { const Ic = ICON[k]; return <Button key={k} size="sm" variant="ghost" aria-pressed={tab === k} onClick={e => { setTab(k); e.currentTarget.scrollIntoView({ block: "nearest", inline: "nearest" }); }} className={`shrink-0 ${tab === k ? "tabbtn-active" : ""}`}><span className={`admin-tab-icon admin-tab-icon-${k}`}><Ic aria-hidden="true" className="h-4 w-4" strokeWidth={2} /></span>{v}</Button>; })}
        </nav>
      </header>
      <main className="mx-auto min-w-0 max-w-6xl space-y-4 p-3 sm:p-4">
        {error && <p role="alert" className="text-sm text-destructive">Erro ao carregar pedidos.</p>}
        {leadsError && <p role="alert" className="text-sm text-destructive">Não foi possível carregar todos os leads. Atualize para tentar novamente.</p>}
        {(isLoading || leadsLoading) && <p role="status" className="text-sm text-muted-foreground">Carregando registros...</p>}
        {tab === "falhas" && <AdminCheckoutFailures />}
        {tab === "pixlog" && <div className="space-y-4"><AdminDivergence /><AdminPixAttempts /></div>}
        {tab === "leads" && <div className="admin-leads"><LiveLeads leads={leads} orders={orders} /></div>}
        {tab === "comprovantes" && <AdminReceiptsPanel orders={orders} openOrder={id => setOpen(orders.find(order => order.id === id) ?? null)} />}
        {tab === "pixel" && (
          <Card className="flex flex-wrap items-center gap-3 p-4 text-sm">
            <Button size="sm" disabled={ttTesting} onClick={runTikTokTest}>{ttTesting ? "Testando..." : "Testar chave do TikTok"}</Button>
            {ttResult && <p role="status" className={ttResult.ok ? "text-primary" : "text-destructive"}>{ttResult.message}</p>}
          </Card>
        )}
        {tab === "pixel" && <Suspense fallback={null}><AdminPixelPanel orders={orders} leads={leads} config={integ.data?.tiktok} loading={integ.isLoading} failed={integ.isError} start={startToday} now={clock} refreshing={integ.isFetching} refresh={() => { void integ.refetch(); void qc.invalidateQueries({queryKey:['admin-orders']}); void refetchLeads(); }} openOrder={id => setOpen(orders.find(o => o.id === id) ?? null)} /></Suspense>}
        {tab === "links" && <div className="space-y-4"><AdminTrackerChoice /><AdminIntegrationKeys /><AdminLinkGenerator /></div>}
        {tab === "gateway" && (
          <div className="space-y-3">
            <p className="text-xs text-muted-foreground">Somente um gateway fica ativo por vez. Os Pix da loja são gerados pelo gateway ativo.</p>
            {integ.data && <AdminGatewayPixTest gateways={integ.data.pix.gateways} active={integ.data.pix.active} />}
            {(integ.data?.pix.gateways ?? []).map(g => ({ ...g, desc: "Pix", ok: g.configured, active: integ.data?.pix.active === g.id })).map(gw => (
              <Card key={gw.id} className="space-y-3 border-2 p-4 text-sm" style={gw.active ? { borderColor: "var(--c-green)", boxShadow: "0 0 24px -8px var(--c-green)" } : undefined}>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-xl" style={{ background: "color-mix(in oklab, var(--c-green) 20%, transparent)", color: "var(--c-green)" }}><Plug className="h-5 w-5" /></div>
                    <div><h2 className="text-base font-bold">{gw.name}</h2><p className="text-xs text-muted-foreground">{gw.desc}</p></div></div>
                  {gw.active ? <span className="chip flex items-center gap-1.5" style={{ "--kc": "var(--c-green)" } as React.CSSProperties}><span className="h-2 w-2 animate-pulse rounded-full" style={{ background: "var(--c-green)" }} />Ativo</span>
                    : <Button size="sm" variant="outline" disabled={switching || !gw.ok} onClick={() => activate(gw.id)}>{switching ? "Trocando..." : "Ativar"}</Button>}
                </div>
                <p>Chave: <b>{gw.ok ? "Cadastrada (protegida)" : "Não cadastrada"}</b></p>
                <Button size="sm" disabled={testing || !gw.ok} onClick={() => runTest(gw.id)}>{testing ? "Testando..." : "Testar conexão"}</Button>
                <GatewayFeeFields gateway={gw} />
              </Card>
            ))}
            {integ.isLoading && <p className="text-xs text-muted-foreground">Carregando...</p>}
            {integ.isError && <p role="alert" className="text-sm text-destructive">Não foi possível carregar os gateways. <Button variant="link" onClick={() => void integ.refetch()}>Tentar novamente</Button></p>}
            {testResult && <p className={testResult.ok ? "text-primary" : "text-destructive"}>{testResult.message}</p>}
            <p className="break-all text-xs text-muted-foreground">Endereço de aviso de pagamento: {integ.data?.pix.webhook}</p>
            <p className="text-xs text-muted-foreground">Novos pedidos usam o gateway ativo; pedidos já criados continuam no gateway em que foram gerados.</p>
          </div>
        )}
        {tab === "dash" ? (
          <>
            <div className="grid grid-cols-2 gap-2 sm:flex">
              {[1, 7, 30, 90].map(d => <Button key={d} size="sm" aria-pressed={days === d} variant={days === d ? "default" : "outline"} onClick={() => setDays(d)}>{d === 1 ? "Hoje (desde 00h)" : `${d} dias`}</Button>)}
            </div>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              <Kpi color="green" label="Faturamento (pago)" value={brl(c.revenue)} hint={delta(c.revenue, p.revenue)} />
              <Kpi color="blue" label="Pedidos" value={String(c.total)} hint={delta(c.total, p.total)} />
              <Kpi color="cyan" label="Pagos" value={String(c.paid)} hint={delta(c.paid, p.paid)} />
              <Kpi color="amber" label="Pendentes" value={String(c.pending)} />
              <Kpi color="red" label="Cancelados / falhos" value={String(c.canceled)} />
              <Kpi color="violet" label="Ticket médio" value={brl(c.ticket)} />
              <Kpi color="pink" label="Conversão (pago / Pix gerado)" value={`${c.conv.toFixed(1)}%`} />
            </div>
            <Suspense fallback={<div className="h-64" />}><SalesCharts orders={orders} startToday={startToday} /></Suspense>
          </>
        ) : tab === "funil" ? (
          <>
            <div className="grid grid-cols-2 gap-2 sm:flex">
              {[1, 7, 30, 90].map(d => <Button key={d} size="sm" aria-pressed={days === d} variant={days === d ? "default" : "outline"} onClick={() => setDays(d)}>{d === 1 ? "Hoje (desde 00h)" : `${d} dias`}</Button>)}
            </div>
            <Kpi color="blue" label="Leads no período" value={String(periodLeads.length)} />
            <Card className="space-y-2 p-4">
              <h2 className="section-title" style={{ "--kc": "var(--c-amber)" } as React.CSSProperties}><Filter className="h-4 w-4" />Funil de visitantes</h2>
              {funnel.map((f, i) => (
                <div key={f.k} className="space-y-1">
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 text-sm"><span>{LEAD[f.k]}</span><b style={{ color: `var(--c-${FC[i]})` }}>{f.n}{funnel[0]?.n ? ` · ${Math.round((f.n / funnel[0].n) * 100)}%` : ""}</b></div>
                  <div className="h-2 overflow-hidden rounded-full bg-secondary"><div className="h-full rounded-full" style={{ width: `${funnel[0]?.n ? (f.n / funnel[0].n) * 100 : 0}%`, background: `var(--c-${FC[i]})` }} /></div>
                </div>
              ))}
            </Card>
          </>
        ) : tab === "ranking" ? (
          <>
            <div className="grid grid-cols-2 gap-2 sm:flex">
              {[1, 7, 30, 90].map(d => <Button key={d} size="sm" aria-pressed={days === d} variant={days === d ? "default" : "outline"} onClick={() => setDays(d)}>{d === 1 ? "Hoje (desde 00h)" : `${d} dias`}</Button>)}
            </div>
            <Card className="p-4">
              <h2 className="section-title mb-2" style={{ "--kc": "var(--c-green)" } as React.CSSProperties}>Ranking de produtos</h2>
              {byProduct.length === 0 ? <p className="text-sm text-muted-foreground">Nenhuma venda paga neste período.</p> :
                byProduct.map((product, i) => {
                  const img = product.addonId ? addonImage[product.addonId] : helmetImageFor(product.name) ?? productImage;
                  const top = byProduct[0]?.quantity || 1;
                  return (
                    <div key={product.key} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-1 border-t py-2 text-sm">
                      <span className="flex min-w-0 items-center gap-2">
                        <b className="w-6 shrink-0 text-center tabular-nums" style={i === 0 ? { color: "var(--c-green)" } : undefined}>{i + 1}º</b>
                        <img src={img} alt={product.name} loading="lazy" decoding="async" className="h-10 w-10 shrink-0 rounded bg-muted object-contain" />
                        <span className="min-w-0 break-words text-xs">{product.name}</span>
                      </span>
                      <span className="shrink-0 tabular-nums">{product.quantity} un</span>
                      <div className="col-span-2 h-1 overflow-hidden rounded-full bg-secondary"><div className="h-full rounded-full" style={{ width: `${(product.quantity / top) * 100}%`, background: "var(--c-green)" }} /></div>
                    </div>
                  );
                })}
            </Card>
          </>
        ) : tab === "pedidos" ? (
          <>
            <div className="grid gap-2 md:grid-cols-5">
              <Input aria-label="Buscar pedidos" placeholder="Buscar nome, e-mail, pedido..." value={q} onChange={e => { setQ(e.target.value); setPage(0); }} className="md:col-span-2" />
              <select aria-label="Filtrar status dos pedidos" className="h-10 rounded-md border bg-background px-2 text-sm" value={st} onChange={e => { setSt(e.target.value); setPage(0); }}>
                <option value="">Todos os status</option>
                {Object.entries(PAY).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                {FUL.map(([k, v]) => <option key={k} value={k}>Pedido: {v}</option>)}
              </select>
              <Input type="date" value={from} onChange={e => { setFrom(e.target.value); setPage(0); }} aria-label="De" />
              <Input type="date" value={to} onChange={e => { setTo(e.target.value); setPage(0); }} aria-label="Até" />
            </div>
            <div className="flex items-center justify-between text-sm">
              <span>{filtered.length} pedidos</span>
              <Button size="sm" variant="outline" onClick={exportCsv} disabled={!filtered.length}>Exportar CSV</Button>
            </div>
            <div className="space-y-2">
              {shown.map(o => (
                <div key={o.id} className="grid gap-2 rounded-lg border bg-card px-3 py-2">
                <Button variant="unstyled" size="unstyled" onClick={() => setOpen(o)} aria-label={`Abrir pedido #${o.id.slice(0, 8)}`} className="order-item grid w-full gap-2 rounded-md text-left text-sm sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
                  <div className="min-w-0">
                    <div className="break-words font-semibold">{o.customer?.name ?? "—"}</div>
                    <div className="mt-1 break-words text-xs font-medium">{orderProduct(o.option_name).name} × {o.quantity}{extraHelmetsDescription(o.extra_helmets) ? ` + ${extraHelmetsDescription(o.extra_helmets)}` : ""}{addonDescription(o.addons) ? ` + ${addonDescription(o.addons)}` : ""}</div>
                    <div className="text-xs text-muted-foreground">#{o.id.slice(0, 8)} · {new Date(o.created_at).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })}</div>
                  </div>
                  <div className="min-w-0 sm:text-right">
                    <div className="font-semibold">{brl(o.amount)}</div>
                    <div className="mt-1 flex flex-wrap gap-1 sm:justify-end"><span className="chip" style={{ "--kc": `var(--c-${PAYC[o.status] ?? "blue"})` } as React.CSSProperties}>{PAY[o.status] ?? o.status}</span>{receiptOrders.has(o.id) && <span className="chip" style={{ "--kc": "var(--c-green)" } as React.CSSProperties}>Comprovante enviado</span>}<span className="chip" style={{ "--kc": "var(--c-violet)" } as React.CSSProperties}>{FUL.find(f => f[0] === o.fulfillment_status)?.[1]}</span></div>
                  </div>
                </Button>
                {PENDING_STATUSES.includes(o.status) && <div className="grid gap-2 border-t pt-3 sm:grid-cols-2"><AdminOrderWhatsApp id={o.id} status={o.status}/>{receiptOrders.has(o.id) && <AdminMarkPaid id={o.id}/>}</div>}
                </div>
              ))}
              {!isLoading && !error && !shown.length && <p className="text-sm text-muted-foreground">Nenhum pedido encontrado.</p>}
            </div>
            <div className="flex items-center justify-center gap-2">
              <Button size="sm" variant="outline" disabled={paging.current === 0} onClick={() => setPage(paging.current - 1)}>Anterior</Button>
              <span className="text-sm">{paging.current + 1} / {pages}</span>
              <Button size="sm" variant="outline" disabled={paging.current + 1 >= pages} onClick={() => setPage(paging.current + 1)}>Próxima</Button>
            </div>
          </>
        ) : null}
      </main>
      <Dialog open={!!open} onOpenChange={v => !v && setOpen(null)}>
        <DialogContent className="dark admin-black max-h-[90vh] overflow-y-auto bg-background text-foreground">
          {open && <>
            <DialogHeader><DialogTitle>Pedido #{open.id.slice(0, 8)}</DialogTitle></DialogHeader>
            <div className="space-y-1 text-sm">
              <Row k="Data" v={new Date(open.created_at).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })} />
              <Row k="Cliente" v={open.customer?.name} /><Row k="E-mail" v={open.customer?.email} />
              <Row k="Telefone" v={open.customer?.phone} /><Row k="CPF/CNPJ" v={open.customer?.document} />
              <Row k="Endereço" v={[open.address?.street, open.address?.number, open.address?.complement, open.address?.neighborhood, `${open.address?.city ?? ""}/${open.address?.state ?? ""}`, open.address?.zipcode].filter(Boolean).join(", ")} />
              <Row k="Produto" v={`${orderProduct(open.option_name).name} × ${open.quantity}`} />
              {extraHelmetsDescription(open.extra_helmets) && <Row k="Outros capacetes" v={extraHelmetsDescription(open.extra_helmets)} />}
              {addonDescription(open.addons) && <Row k="Adicionais" v={addonDescription(open.addons)} />}
              <Row k="Quantidade" v={String(open.quantity)} /><Row k="Complemento" v={open.address?.complement} /><Row k="Pix expira em" v={open.expires_at} /><Row k="Frete" v={open.shipping === "expresso" ? "Envio Expresso" : "Entrega Padrão (grátis)"} />
              <Row k="Total" v={brl(open.amount)} /><Row k="Pagamento" v={`Pix · ${PAY[open.status] ?? open.status}`} />
              <Row k="Transação" v={open.provider_id ?? "—"} /><Row k="ID completo" v={open.id} />
            </div>
            {receiptOrders.has(open.id) && <Row k="Comprovante" v={PENDING_STATUSES.includes(open.status) ? "Enviado, aguardando sua conferência" : "Enviado"} />}
            {receiptOrders.has(open.id) && PENDING_STATUSES.includes(open.status) && <AdminMarkPaid id={open.id} onDone={() => setOpen(null)}/>}
            <AdminOrderContact key={open.id} id={open.id} status={open.status}/>
            {(() => {
              const l = (open.lead_id ? leads.find(x => x.id === open.lead_id) : undefined) ?? leads.find(x => x.order_id === open.id) ?? leads.find(x => x.phone && x.phone === open.customer?.phone);
              return (
                <div className="space-y-1 rounded-lg border p-3 text-sm" style={{ borderColor: "var(--c-pink)" }}>
                  <h3 className="section-title" style={{ "--kc": "var(--c-pink)" } as React.CSSProperties}>Origem e TikTok</h3>
                  {l ? <>
                    <Row k="Origem (utm_source)" v={l.source} /><Row k="Campanha" v={l.campaign} /><Row k="Conjunto" v={l.adset} /><Row k="Anúncio" v={l.ad} />
                    <Row k="ttclid" v={l.ttclid} /><Row k="click_id" v={l.click_id} /><Row k="Página de entrada" v={l.landing} />
                    <Row k="Primeira visita" v={new Date(l.created_at).toLocaleString("pt-BR")} /><Row k="Última atividade" v={new Date(l.last_activity).toLocaleString("pt-BR")} />
                    <Row k="Etapa do funil" v={LEAD[l.status] ?? l.status} /><Row k="Aparelho" v={l.user_agent} /><Row k="Lead" v={l.id} />
                  </> : <p className="text-xs text-muted-foreground">Sem dados de origem para este pedido (cliente abriu sem anúncio ou antes do rastreamento).</p>}
                </div>
              );
            })()}
            <label htmlFor="fulfillment-status" className="mt-2 block text-sm font-medium">Status do pedido</label>
            <select id="fulfillment-status" className="h-10 w-full rounded-md border bg-background px-2 text-sm" value={open.fulfillment_status} onChange={e => setFulfillment(open, e.target.value)}>
              {FUL.map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
            <p className="text-xs text-muted-foreground">O status de pagamento só muda pela confirmação do provedor de Pix.</p>
          </>}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Kpi({ label, value, hint, color }: { label: string; value: string; hint?: string | undefined; color?: string }) {
  return <Card className="kpi p-3" style={{ "--kc": `var(--c-${color ?? "blue"})` } as React.CSSProperties}><div className="kl text-xs text-muted-foreground">{label}</div><div className="kv text-xl font-extrabold">{value}</div>{hint && <div className="text-xs text-muted-foreground">{hint}</div>}</Card>;
}
function Row({ k, v }: { k: string; v?: string | null | undefined }) {
  return <div className="grid gap-1 border-b py-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] sm:gap-3"><span className="text-muted-foreground">{k}</span><span className="min-w-0 break-all sm:text-right">{v || "—"}</span></div>;
}

type LeadRow = { id: string; name: string | null; phone: string | null; email: string | null; status: string; created_at: string; last_activity: string; seen_at: string | null; product: string | null; source: string | null; campaign: string | null; adset: string | null; ad: string | null; ttclid: string | null; click_id: string | null; order_id: string | null; city: string | null; region: string | null; page: string | null; draft: unknown; user_agent: string | null };
const STEP_COLOR: Record<string, string> = { visitou: "blue", checkout: "cyan", endereco: "amber", pix: "pink", falha: "red", pago: "green" };
const STEP_LABEL: Record<string, string> = { visitou: "Vendo o produto", checkout: "No checkout", endereco: "Preenchendo checkout", pix: "Pix gerado", falha: "Falha no Pix", pago: "Pagou" };
/** Where the visitor is right now: derived from the live page, not the furthest step ever reached. */
const currentLeadStep = (page: string | null, status: string) => {
  const p = page ?? "";
  if (p.startsWith("Pedido")) return "pago";
  if (p.includes("Falha")) return "falha";
  if (p.startsWith("Pix")) return "pix";
  if (p.includes("Preenchendo")) return "endereco";
  if (p.startsWith("Checkout")) return "checkout";
  if (p.startsWith("Produto") || p.startsWith("Loja")) return "visitou";
  return status;
};
const DRAFT_LABEL: Record<string, string> = { name: "Nome", phone: "Telefone", email: "E-mail", zipcode: "CEP", state: "UF", city: "Cidade", neighborhood: "Bairro", street: "Rua", number: "Nº", complement: "Compl.", document: "CPF/CNPJ" };

function LiveLeads({ leads, orders }: { leads: LeadRow[]; orders: { id: string; status: string; lead_id?: string | null }[] }) {
  // Who is online is decided by the server's clock, so a wrong computer clock in the admin can never hide visitors.
  const [skew, setSkew] = useState(0);
  const tick = useVisibleClock();
  const [liveRows, setLiveRows] = useState<LeadRow[] | null>(null);
  const [liveError, setLiveError] = useState(false);
  useEffect(() => {
    let alive = true;
    let loading = false;
    const load = async () => {
      if (!alive || loading || document.visibilityState !== 'visible') return;
      loading = true;
      try {
        const { data, error } = await supabase.rpc("live_leads");
        if (!alive) return;
        if (error || !data) { setLiveError(true); setLiveRows(null); return; }
        const d = data as { now: string; leads: LeadRow[] };
        setLiveError(false); setSkew(Date.parse(d.now) - Date.now()); setLiveRows(d.leads);
      } catch { if (alive) { setLiveError(true); setLiveRows(null); } }
      finally { loading = false; }
    };
    void load(); const t = setInterval(() => void load(), 3000);
    const onVisible = () => { if (document.visibilityState === 'visible') void load(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => { alive = false; clearInterval(t); document.removeEventListener('visibilitychange', onVisible); };
  }, []);
  const now = tick + skew;
  const [fStep, setFStep] = useState(""); const [fCity, setFCity] = useState(""); const [fDev, setFDev] = useState(""); const [fSrc, setFSrc] = useState("");
  const isMobile = (l: LeadRow) => /Mobi|Android|iPhone/i.test(l.user_agent ?? "");
  const online = liveRows ?? leads.filter(l => isLeadOnline(leadSeenAt(l), now));
  const stepOf = (l: LeadRow) => currentLeadStep(l.page, l.status);
  const by = (k: string) => online.filter(l => stepOf(l) === k).length;
  const live = online.filter(l => (!fStep || stepOf(l) === fStep) && (!fCity || (l.city ?? "") === fCity) && (!fDev || (fDev === "m") === isMobile(l)) && (!fSrc || [l.source, l.campaign].includes(fSrc)))
    .sort((a, b) => a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id));
  const filling = live.filter(l => stepOf(l) === "endereco");
  const others = live.filter(l => stepOf(l) !== "endereco");
  const uniq = (xs: (string | null)[]) => [...new Set(xs.filter(Boolean) as string[])].sort();
  const cities = uniq(online.map(l => l.city)); const sources = uniq(online.flatMap(l => [l.source, l.campaign]));
  const sel = "h-9 rounded-full border bg-background/60 px-3 text-xs backdrop-blur";
  return (
    <div className="space-y-4">
      {liveError && <p role="alert" className="text-sm text-destructive">Atualização ao vivo indisponível. Exibindo os últimos registros; nova consulta automática em instantes.</p>}
      <Card className="relative overflow-hidden p-5" style={{ background: "linear-gradient(135deg, color-mix(in oklab, var(--c-green) 18%, transparent), color-mix(in oklab, var(--c-cyan) 10%, transparent))" }}>
        <div className="flex items-center gap-4">
          <span className="relative flex h-4 w-4"><span className="absolute inline-flex h-full w-full animate-ping rounded-full opacity-70" style={{ background: "var(--c-green)" }} /><span className="relative inline-flex h-4 w-4 rounded-full" style={{ background: "var(--c-green)" }} /></span>
          <div><div className="text-5xl font-black tabular-nums" style={{ color: "var(--c-green)" }}>{online.length}</div><div className="text-sm text-muted-foreground">pessoas na loja agora</div></div>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
          {Object.keys(STEP_LABEL).map(k => (
            <div key={k} className="rounded-lg border p-2" style={{ borderColor: `var(--c-${STEP_COLOR[k]})` }}>
              <div className="text-2xl font-bold tabular-nums" style={{ color: `var(--c-${STEP_COLOR[k]})` }}>{by(k)}</div>
              <div className="text-xs text-muted-foreground">{STEP_LABEL[k]}</div>
            </div>
          ))}
        </div>
      </Card>
      <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-2 lg:grid-cols-4">
        <select aria-label="Etapa" className={sel} value={fStep} onChange={e => setFStep(e.target.value)}><option value="">Todas as etapas</option>{Object.entries(STEP_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        <select aria-label="Cidade" className={sel} value={fCity} onChange={e => setFCity(e.target.value)}><option value="">Todas as cidades</option>{cities.map(c => <option key={c}>{c}</option>)}</select>
        <select aria-label="Aparelho" className={sel} value={fDev} onChange={e => setFDev(e.target.value)}><option value="">Todos os aparelhos</option><option value="m">Celular</option><option value="d">Computador</option></select>
        <select aria-label="Origem" className={sel} value={fSrc} onChange={e => setFSrc(e.target.value)}><option value="">Todas as origens</option>{sources.map(c => <option key={c}>{c}</option>)}</select>
        {(fStep || fCity || fDev || fSrc) && <Button size="sm" variant="ghost" onClick={() => { setFStep(""); setFCity(""); setFDev(""); setFSrc(""); }}>Limpar</Button>}
        <span className="text-xs text-muted-foreground sm:col-span-2 lg:col-span-4">Mostrando {live.length} · some 45s após fechar ou trocar de aba</span>
      </div>
      {filling.length > 0 && (
        <div className="space-y-2 rounded-xl border-2 p-3" style={{ borderColor: "var(--c-amber)" }}>
          <div className="text-sm font-bold" style={{ color: "var(--c-amber)" }}>Preenchendo o checkout agora ({filling.length})</div>
          <div className="grid gap-3 md:grid-cols-2">{filling.map(card)}</div>
        </div>
      )}
      {others.length > 0 && filling.length > 0 && <div className="text-sm font-semibold text-muted-foreground">Demais visitantes ({others.length})</div>}
      <div className="grid gap-3 md:grid-cols-2">{others.map(card)}</div>
      {!live.length && online.length > 0 && <Card className="p-6 text-center text-sm text-muted-foreground">Nenhum visitante com esses filtros.</Card>}
      {!online.length && <Card className="p-8 text-center text-sm text-muted-foreground">Ninguém na loja agora. Os visitantes aparecem aqui em tempo real.</Card>}
    </div>
  );
  function card(l: LeadRow) {
        {
          const paid = orders.some(o => o.status === "approved" && (o.lead_id === l.id || o.id === l.order_id));
          const col = `var(--c-${paid ? "green" : STEP_COLOR[stepOf(l)] ?? "blue"})`;
          const draft = (l.draft && typeof l.draft === "object" ? l.draft : {}) as Record<string, string>;
          const entries = Object.entries(draft).filter(([, v]) => v);
          const typing = l.page?.includes("Preenchendo") && elapsedLeadSeconds(l.last_activity, now) <= 6;
          return (
            <Card key={l.id} className="space-y-2 border-l-4 p-4 text-sm animate-in fade-in" style={{ borderLeftColor: col, boxShadow: `0 0 20px -10px ${col}` }}>
              <div className="grid min-w-0 gap-2 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start">
                <div className="min-w-0">
                  <div className="truncate text-base font-semibold">{l.name || draft["name"] || `Visitante #${l.id.slice(0, 6)}`}</div>
                  <div className="text-xs text-muted-foreground">{l.city ? `${l.city}${l.region ? ` - ${l.region}` : ""}` : "Cidade desconhecida"} · {/Mobi|Android|iPhone/i.test(l.user_agent ?? "") ? "Celular" : "Computador"}</div>
                </div>
                <span className="chip w-fit" style={{ "--kc": col } as React.CSSProperties}>{paid ? "Pagou" : STEP_LABEL[stepOf(l)] ?? l.status}</span>
                {!paid && l.status !== stepOf(l) && l.status === "pix" && <span className="text-xs text-muted-foreground sm:col-span-2">Já gerou Pix antes</span>}
              </div>
              <div className="flex items-center gap-2 rounded-md px-3 py-2 font-medium" style={{ background: `color-mix(in oklab, ${col} 16%, transparent)`, color: col }}>
                <span className="h-2 w-2 shrink-0 animate-pulse rounded-full" style={{ background: col }} /><span className="min-w-0 break-words">{l.page ?? "Navegando"}{typing && <span className="block text-xs">digitando…</span>}</span>
              </div>
              {entries.length > 0 && (
                <div className="grid grid-cols-2 gap-x-3 gap-y-1 rounded-md border p-2 text-xs">
                  {entries.map(([k, v]) => <div key={k} className="min-w-0"><span className="text-muted-foreground">{DRAFT_LABEL[k] ?? k}: </span><b className="break-words">{v}</b></div>)}
                </div>
              )}
              <div className="text-xs text-muted-foreground tabular-nums">Entrou {new Date(l.created_at).toLocaleTimeString("pt-BR", { timeZone: "America/Sao_Paulo" })} · Desde a entrada: {formatLeadDuration(elapsedLeadSeconds(l.created_at, now))} · Última interação há {formatLeadDuration(elapsedLeadSeconds(l.last_activity, now))}{l.product ? ` · ${l.product}` : ""}</div>
              <div className="flex flex-wrap gap-1 text-xs">
                <span className="chip" style={{ "--kc": "var(--c-violet)" } as React.CSSProperties}>{l.source ?? "direto"}</span>
                {l.campaign && <span className="chip" style={{ "--kc": "var(--c-amber)" } as React.CSSProperties}>Campanha: {l.campaign}</span>}
                {l.adset && <span className="chip" style={{ "--kc": "var(--c-cyan)" } as React.CSSProperties}>Conjunto: {l.adset}</span>}
                {l.ad && <span className="chip" style={{ "--kc": "var(--c-pink)" } as React.CSSProperties}>Anúncio: {l.ad}</span>}
                {l.ttclid && <span className="chip" style={{ "--kc": "var(--c-red)" } as React.CSSProperties}>TikTok</span>}
              </div>
            </Card>
          );
        }
  }
}
