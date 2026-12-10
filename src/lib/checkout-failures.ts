// Pure, browser-safe aggregation: turns orders/leads into anonymous counts for AI analysis.
export type FailureOrder = { status: string; gateway: string; created_at: string; pix_code: string | null; amount: number; shipping: string; addons: unknown };
export type FailureLead = { status: string; page: string | null; user_agent: string | null; created_at: string; source: string | null };

const device = (ua: string | null) => !ua ? 'desconhecido' : /iphone|ipad/i.test(ua) ? 'iOS' : /android/i.test(ua) ? 'Android' : /linux|x11/i.test(ua) ? 'Linux/robô provável' : 'Desktop';
const bump = (m: Record<string, number>, k: string) => { m[k] = (m[k] ?? 0) + 1; };
const hourBR = (iso: string) => String((new Date(iso).getUTCHours() + 21) % 24).padStart(2, '0') + 'h';

export function summarizeFailures(orders: FailureOrder[], leads: FailureLead[]) {
  const orderStatus: Record<string, number> = {}, byGateway: Record<string, number> = {}, withoutPix: Record<string, number> = {}, pendingByHour: Record<string, number> = {};
  for (const o of orders) {
    bump(orderStatus, o.status); bump(byGateway, `${o.gateway}:${o.status}`);
    if (!o.pix_code) bump(withoutPix, o.gateway);
    if (o.status === 'pending') bump(pendingByHour, hourBR(o.created_at));
  }
  const leadStatus: Record<string, number> = {}, lastPage: Record<string, number> = {}, stuckDevice: Record<string, number> = {}, sources: Record<string, number> = {};
  for (const l of leads) {
    bump(leadStatus, l.status); bump(sources, l.source ?? 'direto');
    if (l.status === 'checkout' || l.status === 'endereco') { bump(lastPage, l.page ?? 'sem página'); bump(stuckDevice, device(l.user_agent)); }
  }
  return { pedidos: orders.length, orderStatus, byGateway, pedidosSemPix: withoutPix, pendentesPorHora: pendingByHour, leads: leads.length, leadStatus, ultimaPaginaDeQuemParou: lastPage, dispositivoDeQuemParou: stuckDevice, origens: sources };
}
