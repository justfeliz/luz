import { describe, it, expect } from 'vitest';
import { brasiliaHour, hourlyRevenue, hourlyPix, hourlyRevenueAverage } from '@/lib/admin-hourly';
import { brasiliaMidnight } from '@/lib/admin-period';

const startToday = brasiliaMidnight(Date.parse('2026-11-04T18:00:00Z'));

const paidToday = { status: 'approved', amount: 6895, created_at: '2026-11-04T17:05:00Z', paid_at: '2026-11-04T17:30:00Z' };
const paidYesterday = { status: 'approved', amount: 10000, created_at: '2026-11-03T16:40:00Z', paid_at: '2026-11-03T17:00:00Z' };
const openToday = { status: 'pending', amount: 6895, created_at: '2026-11-04T17:59:00Z', paid_at: null };
const paidLongAgo = { status: 'approved', amount: 9900, created_at: '2026-10-28T16:00:00Z', paid_at: '2026-10-28T17:00:00Z' };

describe('hourly admin charts', () => {
  it('reads the Brasília hour, rolling midnight to 0', () => {
    expect(brasiliaHour('2026-11-04T03:00:00Z')).toBe(0);
    expect(brasiliaHour('2026-11-04T02:59:59Z')).toBe(23);
    expect(brasiliaHour('2026-11-04T17:30:00Z')).toBe(14);
  });

  it('buckets today\'s paid revenue by hour and ignores other days and unpaid orders', () => {
    const out = hourlyRevenue([paidToday, paidYesterday, openToday], startToday);
    expect(out).toHaveLength(24);
    expect(out[14]).toMatchObject({ h: '14h', v: 6895, n: 1 });
    expect(out.reduce((a, x) => a + x.v, 0)).toBe(6895);
  });

  it('counts Pix generated and paid in the same hour', () => {
    const out = hourlyPix([paidToday, paidYesterday, openToday], startToday);
    expect(out[14]!).toMatchObject({ h: '14h', gerados: 2, pagos: 1 });
    expect(out[14]!.conv).toBe(50);
    expect(out[14]!.ticket).toBe(6895);
    expect(out[15]!.gerados).toBe(0);
  });

  it('averages revenue per hour over the last 7 days and drops older orders', () => {
    const out = hourlyRevenueAverage([paidToday, paidYesterday, paidLongAgo], startToday, 7);
    expect(out[14]!.v).toBe(Math.round((6895 + 10000) / 7));
    expect(out[13]!.v).toBe(0);
  });
});
