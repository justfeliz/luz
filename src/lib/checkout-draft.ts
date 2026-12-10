import { z } from 'zod';

const text = z.string().max(200);
const draftSchema = z.object({
  customer: z.object({ name: text, email: text, document: text, phone: text }),
  address: z.object({ street: text, number: text, complement: text, neighborhood: text, city: text, state: text, zipcode: text }),
  defaultAddress: z.boolean(),
});
type Draft = z.infer<typeof draftSchema>;
const key = 'luzevela_checkout_draft';

export function readCheckoutDraft(): Draft | null {
  try {
    const raw = sessionStorage.getItem(key);
    if (!raw) return null;
    const result = draftSchema.safeParse(JSON.parse(raw));
    return result.success ? result.data : null;
  } catch { return null; }
}

export function writeCheckoutDraft(value: Draft) {
  try { sessionStorage.setItem(key, JSON.stringify(value)); } catch { /* In-memory draft still works when storage is unavailable. */ }
}