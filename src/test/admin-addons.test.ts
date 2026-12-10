import { describe, it, expect } from 'vitest';
import { addonSales } from '@/lib/admin-addons';
import { brasiliaMidnight } from '@/lib/admin-period';

const startToday = brasiliaMidnight(Date.parse('2026-11-04T18:00:00Z'));

const withLuva = { status: 'approved', amount: 72365, created_at: '2026-11-04T17:00:00Z', paid_at: '2026-11-04T17:30:00Z', addons: [{ id: 'luva' }] };
const plain = { status: 'approved', amount: 6895, created_at: '2026-11-04T16:00:00Z', paid_at: '2026-11-04T16:20:00Z', addons: [] };
const two = { status: 'approved', amount: 11599, created_at: '2026-11-04T15:00:00Z', paid_at: '2026-11-04T15:10:00Z', addons: [{ id: 'jacket', size: 'M' }, { id: 'lona' }] };
const unpaidWithAddon = { status: 'pending', amount: 10310, created_at: '2026-11-04T14:00:00Z', paid_at: null, addons: [{ id: 'luva' }] };
const old = { status: 'approved', amount: 6895, created_at: '2026-10-20T12:00:00Z', paid_at: '2026-10-20T12:05:00Z', addons: [{ id: 'athlon' }] };

describe('order bump sales', () => {
  it('counts only paid orders inside the window and their add-ons', () => {
    const out = addonSales([withLuva, plain, two, unpaidWithAddon, old], startToday, 7);
    expect(out.paidOrders).toBe(3);
    expect(out.withAddon).toBe(2);
    expect(out.taxa).toBe(66.7);
    expect(out.addonRevenue).toBe(3415 + 3907 + 4794);
    expect(out.rows.map(r => r.id).sort()).toEqual(['jacket', 'lona', 'luva']);
    expect(out.rows.find(r => r.id === 'luva')).toMatchObject({ qtd: 1, hoje: 1, receita: 3415 });
  });

  it('reports today separately from the week', () => {
    const out = addonSales([withLuva, plain, two, unpaidWithAddon, old], startToday, 7);
    expect(out.paidToday).toBe(3);
    expect(out.withAddonToday).toBe(2);
    expect(out.taxaHoje).toBe(66.7);
    expect(out.rows.every(r => r.hoje <= r.qtd)).toBe(true);
  });

  it('shows zero rate when nothing was paid', () => {
    const out = addonSales([unpaidWithAddon], startToday, 7);
    expect(out).toMatchObject({ paidOrders: 0, withAddon: 0, taxa: 0, rows: [] });
  });
});
