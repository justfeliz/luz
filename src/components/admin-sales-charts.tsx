import { useMemo } from "react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Legend } from "recharts";
import { Card } from "@/components/ui/card";
import { brasiliaDate } from "@/lib/admin-period";
import { hourlyRevenue, hourlyPix, hourlyRevenueAverage, type HourlyOrder } from "@/lib/admin-hourly";
import { addonSales } from "@/lib/admin-addons";

type O = HourlyOrder & { option_name?: string; shipping?: string; addons?: unknown };
const PEND = ["pending", "processing", "under_review"];
const PALETTE = ["var(--c-green)", "var(--c-amber)", "var(--admin-chart-cyan)", "var(--admin-chart-violet)", "var(--admin-chart-coral)", "var(--admin-chart-neutral)"];

/** Short axis labels for the order-bump chart; falls back to the full name. */
const BUMP_LABEL: Record<string, string> = {
  jacket: "Jaqueta Norisk", lavadora: "Lavadora Vonder", "wash-kit": "Kit Vonixx", athlon: "Módulo Athlon",
  compressor: "Mini Compressor", charger: "Carregador Woosh", comunicador: "Intercomunicador", luva: "Luva NDK",
  lona: "Capa / Lona", cavalete: "Cavalete", "mini-bomba": "Mini Bomba",
};
const ax = { tick: { fill: "var(--muted-foreground)", fontSize: 11 }, axisLine: false, tickLine: false } as const;
const brl = (c: number) => (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const short = (c: number) => c >= 100000 ? `${(c / 100000).toFixed(1)}k` : `${Math.round(c / 100)}`;
const tip = { contentStyle: { background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 12, color: "var(--foreground)" }, labelStyle: { color: "var(--muted-foreground)" } };

export function SalesCharts({ orders, startToday }: { orders: O[]; startToday: number }) {
  const paid = useMemo(() => orders.filter(o => o.status === "approved"), [orders]);
  const revenue = useMemo(() => hourlyRevenue(orders, startToday), [orders, startToday]);
  const pix = useMemo(() => hourlyPix(orders, startToday), [orders, startToday]);
  const avg7 = useMemo(() => hourlyRevenueAverage(orders, startToday, 7), [orders, startToday]);
  const bumps = useMemo(() => addonSales(orders as { status: string; amount: number; created_at: string; paid_at: string | null; addons: unknown }[], startToday, 7), [orders, startToday]);
  const status = useMemo(() => {
    const t = orders.filter(o => brasiliaDate(o.created_at) === brasiliaDate(startToday));
    return [{ name: "Pago", v: t.filter(o => o.status === "approved").length }, { name: "Aguardando", v: t.filter(o => PEND.includes(o.status)).length }, { name: "Outros", v: t.filter(o => o.status !== "approved" && !PEND.includes(o.status)).length }].filter(x => x.v);
  }, [orders, startToday]);
  const products = useMemo(() => {
    const m = new Map<string, number>();
    for (const o of paid) { const k = (o.option_name ?? "Outro").split(" - ")[0]?.slice(0, 28) ?? "Outro"; m.set(k, (m.get(k) ?? 0) + o.amount); }
    const arr = [...m].sort((a, b) => b[1] - a[1]).map(([name, v]) => ({ name, v }));
    return arr.length > 6 ? [...arr.slice(0, 5), { name: "Outros", v: arr.slice(5).reduce((a, x) => a + x.v, 0) }] : arr;
  }, [paid]);
  const shipping = useMemo(() => {
    const m = new Map<string, number>();
    for (const o of paid) { const k = o.shipping || "Padrão"; m.set(k, (m.get(k) ?? 0) + 1); }
    return [...m].map(([name, v]) => ({ name, v }));
  }, [paid]);

  const best = revenue.reduce<(typeof revenue)[number] | undefined>((a, x) => !a || x.v > a.v ? x : a, undefined);
  const totalToday = revenue.reduce((a, x) => a + x.v, 0);
  const genTotal = pix.reduce((a, x) => a + x.gerados, 0);
  const paidTotal = pix.reduce((a, x) => a + x.pagos, 0);

  return (
    <div className="grid gap-4 lg:grid-cols-5">
      <Card className="p-4 lg:col-span-3">
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="section-title" style={{ "--kc": "var(--c-green)" } as React.CSSProperties}>Faturamento por hora — hoje</h2>
          <strong className="tabular-nums">{brl(totalToday)}</strong>
        </div>
        <div className="h-56"><ResponsiveContainer width="100%" height="100%">
          <AreaChart data={revenue} margin={{ left: -12, right: 8, top: 8 }}>
            <defs><linearGradient id="gv" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--c-green)" stopOpacity={0.5} /><stop offset="100%" stopColor="var(--c-green)" stopOpacity={0} /></linearGradient></defs>
            <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="h" interval={2} {...ax} />
            <YAxis tickFormatter={short} {...ax} />
            <Tooltip {...tip} formatter={(v: number, _k, p) => [`${brl(v)} · ${p.payload.n} vendas`, "Faturamento"]} />
            <Area type="monotone" dataKey="v" stroke="var(--c-green)" strokeWidth={2.5} fill="url(#gv)" dot={{ r: 3, fill: "var(--c-green)" }} />
          </AreaChart>
        </ResponsiveContainer></div>
        {best && best.v > 0 && <p className="mt-2 text-xs text-muted-foreground">Melhor hora: {best.h} · {brl(best.v)} · {best.n} vendas</p>}
      </Card>
      <Card className="p-4 lg:col-span-2">
        <h2 className="section-title mb-3" style={{ "--kc": "var(--c-amber)" } as React.CSSProperties}>Pix gerados x pagos por hora — hoje</h2>
        <div className="h-56"><ResponsiveContainer width="100%" height="100%">
          <BarChart data={pix} margin={{ left: -20, right: 4, top: 8 }}>
            <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="h" interval={3} {...ax} /><YAxis allowDecimals={false} {...ax} />
            <Tooltip {...tip} cursor={{ fill: "var(--secondary)" }} /><Legend wrapperStyle={{ fontSize: 12 }} />
            <Bar dataKey="gerados" name="Gerados" fill="var(--c-amber)" radius={[6, 6, 0, 0]} />
            <Bar dataKey="pagos" name="Pagos" fill="var(--c-green)" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer></div>
        <p className="mt-2 text-xs text-muted-foreground">{genTotal} gerados · {paidTotal} pagos · {genTotal ? (paidTotal / genTotal * 100).toFixed(1) : "0.0"}% pagos</p>
      </Card>
      <Card className="p-4 lg:col-span-3">
        <h2 className="section-title mb-3" style={{ "--kc": "var(--admin-chart-cyan)" } as React.CSSProperties}>Conversão e ticket médio por hora — hoje</h2>
        <div className="h-56"><ResponsiveContainer width="100%" height="100%">
          <LineChart data={pix} margin={{ left: -12, right: 0, top: 8 }}>
            <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="h" interval={2} {...ax} /><YAxis yAxisId="c" unit="%" {...ax} /><YAxis yAxisId="t" orientation="right" tickFormatter={short} {...ax} />
            <Tooltip {...tip} formatter={(v: number, k) => k === "Ticket médio" ? brl(v) : `${v}%`} /><Legend wrapperStyle={{ fontSize: 12 }} />
            <Line yAxisId="c" dataKey="conv" name="Conversão" stroke="var(--admin-chart-cyan)" strokeWidth={2.5} dot={false} />
            <Line yAxisId="t" dataKey="ticket" name="Ticket médio" stroke="var(--admin-chart-violet)" strokeWidth={2.5} dot={false} />
          </LineChart>
        </ResponsiveContainer></div>
      </Card>
      <Card className="p-4 lg:col-span-2">
        <h2 className="section-title mb-3" style={{ "--kc": "var(--c-green)" } as React.CSSProperties}>Pedidos de hoje por situação</h2>
        <Donut data={status} colors={["var(--c-green)", "var(--c-amber)", "var(--admin-chart-other)"]} fmt={v => `${v} pedidos`} />
      </Card>
      <Card className="p-4 lg:col-span-3">
        <h2 className="section-title mb-3" style={{ "--kc": "var(--admin-chart-coral)" } as React.CSSProperties}>Média de faturamento por hora — últimos 7 dias</h2>
        <div className="h-56"><ResponsiveContainer width="100%" height="100%">
          <BarChart data={avg7} margin={{ left: -12, right: 4, top: 8 }}>
            <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="h" interval={2} {...ax} /><YAxis tickFormatter={short} {...ax} />
            <Tooltip {...tip} cursor={{ fill: "var(--secondary)" }} formatter={(v: number) => [brl(v), "Média"]} />
            <Bar dataKey="v" fill="var(--admin-chart-coral)" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer></div>
      </Card>
      <Card className="p-4 lg:col-span-2">
        <h2 className="section-title mb-3" style={{ "--kc": "var(--c-green)" } as React.CSSProperties}>Faturamento por produto</h2>
        <Donut data={products} colors={PALETTE} fmt={brl} />
      </Card>
      <Card className="p-4 lg:col-span-5">
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="section-title" style={{ "--kc": "var(--admin-chart-pink)" } as React.CSSProperties}>Adicionais vendidos — últimos 7 dias</h2>
          <strong className="tabular-nums">{brl(bumps.addonRevenue)}</strong>
        </div>
        <p className="mb-3 text-xs text-muted-foreground">
          {bumps.withAddon} de {bumps.paidOrders} pedidos pagos levaram um adicional ({bumps.taxa}%) · hoje: {bumps.withAddonToday} de {bumps.paidToday} ({bumps.taxaHoje}%)
        </p>
        {bumps.rows.length ? (
          <div style={{ height: Math.max(200, bumps.rows.length * 34) }}><ResponsiveContainer width="100%" height="100%">
            <BarChart layout="vertical" data={bumps.rows.map(r => ({ ...r, curto: BUMP_LABEL[r.id] ?? r.name }))} margin={{ left: 8, right: 24, top: 4, bottom: 4 }}>
              <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" horizontal={false} />
              <XAxis type="number" allowDecimals={false} {...ax} />
              <YAxis type="category" dataKey="curto" width={170} {...ax} />
              <Tooltip {...tip} cursor={{ fill: "var(--secondary)" }} formatter={(v: number, _k, p) => [`${v} vendidos · ${brl(p.payload.receita)} · hoje ${p.payload.hoje}`, "Adicional"]} />
              <Bar dataKey="qtd" fill="var(--admin-chart-pink)" radius={[0, 6, 6, 0]} barSize={16} />
            </BarChart>
          </ResponsiveContainer></div>
        ) : <p className="grid h-40 place-items-center text-sm text-muted-foreground">Nenhum adicional vendido ainda</p>}
      </Card>
      <Card className="p-4 lg:col-span-5">
        <h2 className="section-title mb-3" style={{ "--kc": "var(--admin-chart-violet)" } as React.CSSProperties}>Vendas por tipo de frete</h2>
        <Donut data={shipping} colors={PALETTE.slice(2)} fmt={v => `${v} vendas`} />
      </Card>
    </div>
  );
}

function Donut({ data, colors, fmt }: { data: { name: string; v: number }[]; colors: string[]; fmt: (v: number) => string }) {
  if (!data.length) return <p className="grid h-56 place-items-center text-sm text-muted-foreground">Sem dados ainda</p>;
  return <div className="h-56"><ResponsiveContainer width="100%" height="100%">
    <PieChart>
      <Pie data={data} dataKey="v" nameKey="name" innerRadius="55%" outerRadius="85%" paddingAngle={2} stroke="var(--card)">
        {data.map((_, i) => <Cell key={i} fill={colors[i % colors.length]} />)}
      </Pie>
      <Tooltip {...tip} formatter={(v: number) => fmt(v)} /><Legend wrapperStyle={{ fontSize: 12 }} />
    </PieChart>
  </ResponsiveContainer></div>;
}
