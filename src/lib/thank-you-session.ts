import { z } from 'zod';
import { accessSchema, orderSchema, type CheckoutAddon, type ExtraHelmet, type ShippingChoice } from './checkout-rules';
import type { CheckoutDetails } from '@/components/checkout-address';

/** The Pix record the payment screen keeps for the customer. */
const storedOrderSchema = z.object({
  id: z.string().min(1),
  status: z.string(),
  code: z.string().nullable(),
  image: z.string().nullable(),
  expiresAt: z.string().nullable(),
  amount: z.number().int().nonnegative(),
});

export type ThankYouSession = {
  access: { id: string; token: string };
  order: z.infer<typeof storedOrderSchema>;
  option: string;
  quantity: number;
  shipping: ShippingChoice;
  addons: CheckoutAddon[];
  extraHelmets: ExtraHelmet[];
  details: CheckoutDetails;
};

/**
 * Reads the checkout session left by the payment screen so the thank-you page can show the order
 * without putting personal data or payment capabilities in the URL. Invalid or missing data returns null.
 */
export function readThankYouSession(raw: string | null): ThankYouSession | null {
  if (!raw) return null;
  let stored: unknown;
  try { stored = JSON.parse(raw); } catch { return null; }
  if (typeof stored !== 'object' || stored === null) return null;
  const record = stored as Record<string, unknown>;
  const access = accessSchema.safeParse(record['access']);
  const order = storedOrderSchema.safeParse(record['order']);
  // The record must belong to the same order the capability opens, otherwise the page could show someone else's summary.
  if (!access.success || !order.success || order.data.id !== access.data.id) return null;
  const details = orderSchema.safeParse({
    ...access.data,
    option: record['option'],
    quantity: record['quantity'],
    shipping: record['shipping'],
    addons: record['addons'] ?? [],
    extraHelmets: record['extraHelmets'] ?? [],
    customer: record['customer'],
    address: record['address'],
  });
  if (!details.success) return null;
  return {
    access: access.data,
    order: order.data,
    option: details.data.option,
    quantity: details.data.quantity,
    shipping: details.data.shipping,
    addons: details.data.addons,
    extraHelmets: details.data.extraHelmets,
    details: { customer: details.data.customer, address: details.data.address, defaultAddress: true },
  };
}
