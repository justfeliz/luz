import { storeProductIds, validStandaloneOption, standaloneCents, type AddonId } from '@/lib/checkout-rules';

/** Cart of the Loja products (kept apart from the Air Fryer cart so neither overwrites the other). */
export const STORE_CART_KEY = 'luzevela_store_cart';

export type StoreCartItem = { id: AddonId; option: string; qty: number };

// Current products plus the previous storefront catalog, so an old browser cart
// is not lost just because the storefront changed.
const legacyCartProductIds = ['arvore-natal-kit', 'projetor-papai-noel', 'projetor-solar-natal', 'luzes-jardim-natal'] as const;
const isStoreProduct = (id: string): id is AddonId => ([...storeProductIds, ...legacyCartProductIds] as readonly string[]).includes(id);

const clampQty = (value: unknown) => {
  const qty = Math.floor(Number(value));
  return Number.isFinite(qty) ? Math.min(10, Math.max(1, qty)) : 1;
};

/**
 * Only current storefront products with a valid variation enter the cart.
 * The same variation is merged into one line, and the tree keeps a single variation:
 * its price follows the chosen height, which the checkout extras list cannot carry.
 */
export const parseStoreCart = (raw: unknown): StoreCartItem[] => {
  if (!Array.isArray(raw)) return [];
  const items: StoreCartItem[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== 'object') continue;
    const { id, option, qty } = entry as { id?: unknown; option?: unknown; qty?: unknown };
    if (typeof id !== 'string' || typeof option !== 'string' || !isStoreProduct(id)) continue;
    if (!validStandaloneOption(id, option)) continue;
    const quantity = clampQty(qty);
    const same = items.find(item => item.option === option);
    if (same) { same.qty = Math.min(10, same.qty + quantity); continue; }
    if (id === 'arvore-natal-kit') {
      const tree = items.find(item => item.id === 'arvore-natal-kit');
      if (tree) { tree.option = option; tree.qty = quantity; continue; }
    }
    items.push({ id, option, qty: quantity });
  }
  // The checkout charges extras once each, so only the primary line may hold more than one unit;
  // otherwise the cart subtotal and the Pix total would disagree.
  const primary = items.find(item => item.id === 'arvore-natal-kit') ?? items[0];
  for (const item of items) if (item !== primary) item.qty = 1;
  return items;
};

/** Highest quantity a line may have, matching what the checkout can charge. */
export const storeCartMaxQty = (items: StoreCartItem[], option: string) => {
  const primary = items.find(item => item.id === 'arvore-natal-kit') ?? items[0];
  return primary?.option === option ? 10 : 1;
};

export const addStoreCartItem = (items: StoreCartItem[], item: StoreCartItem): StoreCartItem[] =>
  parseStoreCart([...items, item]);

export const setStoreCartQty = (items: StoreCartItem[], option: string, qty: number): StoreCartItem[] =>
  parseStoreCart(items.flatMap(item => (item.option === option ? (qty < 1 ? [] : [{ ...item, qty }]) : [item])));

export const removeStoreCartItem = (items: StoreCartItem[], option: string): StoreCartItem[] =>
  items.filter(item => item.option !== option);

export const storeCartCount = (items: StoreCartItem[]) => items.reduce((sum, item) => sum + item.qty, 0);

/** Server-safe prices: every line is priced by the shared checkout rules, never by the browser. */
export const storeCartSubtotalCents = (items: StoreCartItem[]) =>
  items.reduce((sum, item) => sum + standaloneCents(item.id, item.option) * item.qty, 0);

/**
 * Handoff to the checkout: the primary option carries one product, the rest become checkout extras.
 * The tree is always the primary option because its price depends on the chosen height.
 */
export const storeCartCheckout = (items: StoreCartItem[]) => {
  const primary = items.find(item => item.id === 'arvore-natal-kit') ?? items[0];
  if (!primary) return null;
  const rest = items.filter(item => item.option !== primary.option);
  return { opcao: primary.option, qtd: primary.qty, addons: rest.map(item => item.id).join(','), extras: '' };
};

export const readStoreCart = (): StoreCartItem[] => {
  try { return parseStoreCart(JSON.parse(localStorage.getItem(STORE_CART_KEY) || '[]')); } catch { return []; }
};

export const writeStoreCart = (items: StoreCartItem[]) => {
  try { localStorage.setItem(STORE_CART_KEY, JSON.stringify(items)); } catch { /* ignora */ }
};

export const clearStoreCart = () => {
  try { localStorage.removeItem(STORE_CART_KEY); } catch { /* ignora */ }
};
