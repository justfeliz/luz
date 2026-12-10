import { addonsSchema, addonNames, type AddonId } from '@/lib/checkout-rules';
import { orderProduct } from './order-product';

type ProductOrder = { status: string; option_name: string; quantity: number; addons: unknown; shipping?: string };
export type ProductSale = { key: string; name: string; quantity: number; addonId: AddonId | undefined };

/** Count paid items, independent of shipping and size. Each addon is one per order. */
export function paidProductSales(orders: ProductOrder[]): ProductSale[] {
  const products = new Map<string, ProductSale>();
  const add = (key: string, name: string, quantity: number, addonId?: AddonId) => {
    const previous = products.get(key);
    products.set(key, { key, name, quantity: (previous?.quantity ?? 0) + quantity, addonId });
  };
  for (const order of orders) {
    if (order.status !== 'approved') continue;
    const model = order.option_name.replace(/\s*·\s*Tam\s+\d+\s*$/i, '').trim();
    const product = orderProduct(order.option_name);
    if (product.id) add(`addon:${product.id}`, product.name, order.quantity, product.id);
    else add(`helmet:${model}`, model, order.quantity);
    const addons = addonsSchema.safeParse(order.addons ?? []);
    if (addons.success) for (const item of addons.data) add(`addon:${item.id}`, addonNames[item.id], 1, item.id);
  }
  return [...products.values()].sort((a, b) => b.quantity - a.quantity || a.name.localeCompare(b.name, 'pt-BR'));
}