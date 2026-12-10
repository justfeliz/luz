import { brasiliaDate } from "@/lib/admin-period";

const DAY = 86400000;

export type HourlyOrder = {
  status: string;
  amount: number;
  paid_at: string | null;
  created_at: string;
};

/** Hour 0-23 in Brasília time (24h clock, midnight reported as 0). */
export const brasiliaHour = (time: number | string) =>
  Number(new Date(time).toLocaleString("en-US", { timeZone: "America/Sao_Paulo", hour: "numeric", hour12: false })) % 24;

const slots = <T extends object>(make: () => T): (T & { h: string })[] =>
  Array.from({ length: 24 }, (_, h) => ({ h: `${h}h`, ...make() }));

/** Revenue of today's paid orders, bucketed by the hour they were paid. */
export function hourlyRevenue(orders: HourlyOrder[], startToday: number) {
  const today = brasiliaDate(startToday);
  const out = slots(() => ({ v: 0, n: 0 }));
  for (const o of orders) {
    if (o.status !== "approved") continue;
    const t = o.paid_at ?? o.created_at;
    if (brasiliaDate(t) !== today) continue;
    const slot = out[brasiliaHour(t)];
    if (slot) { slot.v += o.amount; slot.n += 1; }
  }
  return out;
}

/** Pix generated today bucketed by creation hour, with the paid ones of that same hour. */
export function hourlyPix(orders: HourlyOrder[], startToday: number) {
  const today = brasiliaDate(startToday);
  const out = slots(() => ({ gerados: 0, pagos: 0, conv: 0, ticket: 0 }));
  for (const o of orders) {
    if (brasiliaDate(o.created_at) !== today) continue;
    const slot = out[brasiliaHour(o.created_at)];
    if (!slot) continue;
    slot.gerados += 1;
    if (o.status === "approved") { slot.pagos += 1; slot.ticket += o.amount; }
  }
  for (const s of out) {
    s.conv = s.gerados ? +(s.pagos / s.gerados * 100).toFixed(1) : 0;
    s.ticket = s.pagos ? s.ticket / s.pagos : 0;
  }
  return out;
}

/** Average revenue per hour of day over the last `days` calendar days (Brasília). */
export function hourlyRevenueAverage(orders: HourlyOrder[], startToday: number, days = 7) {
  const from = startToday - (days - 1) * DAY;
  const out = slots(() => ({ v: 0 }));
  for (const o of orders) {
    if (o.status !== "approved") continue;
    const t = Date.parse(o.paid_at ?? o.created_at);
    if (t < from) continue;
    const slot = out[brasiliaHour(t)];
    if (slot) slot.v += o.amount;
  }
  for (const s of out) s.v = Math.round(s.v / days);
  return out;
}
