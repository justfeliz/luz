import { addonsSchema, addonNames, addonPriceCents, type AddonId } from '@/lib/checkout-rules';

const DAY = 86400000;

export type AddonOrder = {
  status: string;
  amount: number;
  created_at: string;
  paid_at: string | null;
  addons: unknown;
};

export type AddonSale = { id: AddonId; name: string; qtd: number; receita: number; hoje: number };

/** How many of each order bump went out with paid orders, and how often buyers took one. */
export function addonSales(orders: AddonOrder[], startToday: number, days = 7) {
  const from = startToday - (days - 1) * DAY;
  const today = startToday;
  const count = new Map<AddonId, number>();
  const todayCount = new Map<AddonId, number>();
  let paidOrders = 0, withAddon = 0, addonRevenue = 0, paidToday = 0, withAddonToday = 0;
  for (const order of orders) {
    if (order.status !== 'approved') continue;
    const t = Date.parse(order.paid_at ?? order.created_at);
    if (t < from) continue;
    const isToday = t >= today;
    paidOrders += 1;
    if (isToday) paidToday += 1;
    const parsed = addonsSchema.safeParse(order.addons ?? []);
    if (!parsed.success || !parsed.data.length) continue;
    withAddon += 1;
    if (isToday) withAddonToday += 1;
    for (const item of parsed.data) {
      count.set(item.id, (count.get(item.id) ?? 0) + 1);
      addonRevenue += addonPriceCents[item.id];
      if (isToday) todayCount.set(item.id, (todayCount.get(item.id) ?? 0) + 1);
    }
  }
  const rows = [...count].map(([id, qtd]) => ({
    id, name: addonNames[id], qtd, receita: qtd * addonPriceCents[id], hoje: todayCount.get(id) ?? 0,
  })).sort((a, b) => b.qtd - a.qtd || a.name.localeCompare(b.name, 'pt-BR'));
  return {
    rows, paidOrders, withAddon, addonRevenue,
    taxa: paidOrders ? +(withAddon / paidOrders * 100).toFixed(1) : 0,
    paidToday, withAddonToday,
    taxaHoje: paidToday ? +(withAddonToday / paidToday * 100).toFixed(1) : 0,
  };
}
