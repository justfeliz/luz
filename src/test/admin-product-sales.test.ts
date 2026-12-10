import { describe, expect, it } from 'vitest';
import { paidProductSales } from '@/lib/admin-product-sales';

const model = 'Norisk FF302 Soul Monocolor Preto Fosco';
const order = { status: 'approved', option_name: `${model} · Tam 58`, quantity: 1, addons: [] };
describe('Paid sales by product', () => {
  it('counts standalone product quantity without inventing a helmet', () => {
    const sales = paidProductSales([{ ...order, option_name: 'produto:lavadora', quantity: 2 }]);
    expect(sales).toEqual([{ key: 'addon:lavadora', name: 'Lavadora de Alta Pressão Vonder LAV 1600', quantity: 2, addonId: 'lavadora' }]);
  });
  it('groups the same helmet across express shipping and sizes', () => {
    const sales = paidProductSales([
      { ...order, shipping: 'padrao' },
      { ...order, option_name: `${model} · Tam 60`, quantity: 2, shipping: 'expresso' },
    ]);
    expect(sales).toEqual([{ key: `helmet:${model}`, name: model, quantity: 3, addonId: undefined }]);
  });
  it('counts bumps once per order and groups jacket sizes', () => {
    const sales = paidProductSales([
      { ...order, quantity: 3, addons: [{ id: 'jacket', size: 'M' }, { id: 'lavadora' }] },
      { ...order, addons: [{ id: 'jacket', size: 'L' }] },
    ]);
    expect(sales.find(item => item.addonId === 'jacket')?.quantity).toBe(2);
    expect(sales.find(item => item.addonId === 'lavadora')?.quantity).toBe(1);
    expect(sales.find(item => item.key === `helmet:${model}`)?.quantity).toBe(4);
  });
  it('excludes unpaid, refunded and disputed orders', () => {
    expect(paidProductSales(['pending', 'refunded', 'chargeback'].map(status => ({ ...order, status, addons: [{ id: 'athlon' }] })))).toEqual([]);
  });
});