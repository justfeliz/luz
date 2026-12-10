import { describe, it, expect } from 'vitest';
import { parseStoreCart, addStoreCartItem, setStoreCartQty, removeStoreCartItem, storeCartCount, storeCartSubtotalCents, storeCartCheckout } from '@/lib/store-cart';
import { totalCents } from '@/lib/checkout-rules';

const TREE_150 = { id: 'arvore-natal-kit' as const, option: 'produto:arvore-natal-kit · 150cm · Verde · 220V', qty: 1 };
const TREE_180 = { id: 'arvore-natal-kit' as const, option: 'produto:arvore-natal-kit · 180cm · Nevada · 110V', qty: 1 };
const SANTA = { id: 'projetor-papai-noel' as const, option: 'produto:projetor-papai-noel', qty: 1 };
const SOLAR = { id: 'projetor-solar-natal' as const, option: 'produto:projetor-solar-natal', qty: 1 };

describe('Loja cart', () => {
  it('keeps only current storefront products with a valid variation', () => {
    expect(parseStoreCart([TREE_150, SANTA])).toEqual([TREE_150, SANTA]);
    expect(parseStoreCart([{ id: 'arvore-natal-kit', option: 'produto:arvore-natal-kit', qty: 1 }])).toEqual([]);
    expect(parseStoreCart([{ id: 'arvore-natal-kit', option: 'produto:arvore-natal-kit · 200cm · Verde · 220V', qty: 1 }])).toEqual([]);
    expect(parseStoreCart([{ id: 'liquidificador-l99', option: 'produto:liquidificador-l99', qty: 1 }])).toEqual([]);
    expect(parseStoreCart([{ id: 'projetor-solar-natal', option: 'produto:outro-produto', qty: 1 }])).toEqual([]);
    expect(parseStoreCart('nada')).toEqual([]);
  });

  it('adds the same variation once, clamps the quantity to 10 and keeps a single tree variation', () => {
    expect(addStoreCartItem([SANTA], SANTA)).toEqual([{ ...SANTA, qty: 2 }]);
    expect(addStoreCartItem([SANTA], { ...SANTA, qty: 12 })).toEqual([{ ...SANTA, qty: 10 }]);
    expect(addStoreCartItem([TREE_150], TREE_180)).toEqual([TREE_180]);
  });

  it('changes and removes a line without touching the others', () => {
    const cart = [TREE_150, SANTA, SOLAR];
    expect(setStoreCartQty(cart, TREE_150.option, 3)).toEqual([{ ...TREE_150, qty: 3 }, SANTA, SOLAR]);
    expect(setStoreCartQty(cart, SANTA.option, 0)).toEqual([TREE_150, SOLAR]);
    expect(removeStoreCartItem(cart, TREE_150.option)).toEqual([SANTA, SOLAR]);
    expect(storeCartCount(setStoreCartQty(cart, TREE_150.option, 3))).toBe(5);
  });

  it('subtotals every line at its own price', () => {
    expect(storeCartSubtotalCents([TREE_180, SANTA, SOLAR])).toBe(8056 + 2990 + 6990);
  });

  it('sends the tree as the primary option so its height price survives the checkout', () => {
    const handoff = storeCartCheckout([SANTA, TREE_180, SOLAR]);
    expect(handoff).not.toBeNull();
    expect(handoff?.opcao).toBe('produto:arvore-natal-kit · 180cm · Nevada · 110V');
    expect(handoff?.qtd).toBe(1);
    expect(handoff?.addons).toBe('projetor-papai-noel,projetor-solar-natal');
    expect(totalCents(handoff!.qtd, 'padrao', [{ id: 'projetor-papai-noel' }, { id: 'projetor-solar-natal' }], handoff!.opcao)).toBe(8056 + 2990 + 6990);
  });

  it('sends a cart without the tree as one primary product plus the other extras', () => {
    const handoff = storeCartCheckout([SANTA, { ...SOLAR, qty: 2 }]);
    expect(handoff?.opcao).toBe('produto:projetor-papai-noel');
    expect(handoff?.qtd).toBe(1);
    expect(handoff?.addons).toBe('projetor-solar-natal');
    expect(totalCents(handoff!.qtd, 'padrao', [{ id: 'projetor-solar-natal' }], handoff!.opcao)).toBe(2990 + 6990);
    expect(storeCartCheckout([])).toBeNull();
  });
});

describe('cart matches checkout charges', () => {
  it('keeps extra lines at one unit so the cart subtotal equals the Pix total', async () => {
    const { parseStoreCart, storeCartMaxQty } = await import('@/lib/store-cart');
    const tree = 'produto:arvore-natal-kit · 150cm · Verde · 220V';
    const items = parseStoreCart([{ id: 'arvore-natal-kit', option: tree, qty: 3 }, { id: 'projetor-papai-noel', option: 'produto:projetor-papai-noel', qty: 4 }]);
    expect(items.map(i => i.qty)).toEqual([3, 1]);
    expect(storeCartMaxQty(items, tree)).toBe(10);
    expect(storeCartMaxQty(items, 'produto:projetor-papai-noel')).toBe(1);
  });
});
