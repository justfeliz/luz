import { z } from 'zod';

export const utmifyKeys = ['src', 'sck', 'utm_source', 'utm_campaign', 'utm_medium', 'utm_content', 'utm_term'] as const;
const value = z.string().max(1000).nullable().optional();
export const utmifyTrackingSchema = z.object({ src: value, sck: value, utm_source: value, utm_campaign: value, utm_medium: value, utm_content: value, utm_term: value });
export type UtmifyTracking = z.infer<typeof utmifyTrackingSchema>;
export function normalizeUtmifyTracking(input: unknown) {
  const parsed = utmifyTrackingSchema.safeParse(input);
  return Object.fromEntries(utmifyKeys.map(key => [key, parsed.success ? parsed.data[key] ?? null : null])) as Record<typeof utmifyKeys[number], string | null>;
}

// Keep a complete campaign together, never splice identifiers from different ads.
export function captureUtmifyTracking() {
  if (typeof window === 'undefined') return normalizeUtmifyTracking({});
  const params = new URLSearchParams(window.location.search);
  const incoming = normalizeUtmifyTracking(Object.fromEntries(utmifyKeys.map(key => [key, params.get(key)?.slice(0, 1000) ?? null])));
  try {
    const key = 'casa-completa-utmify';
    if (Object.values(incoming).some(Boolean)) sessionStorage.setItem(key, JSON.stringify(incoming));
    return normalizeUtmifyTracking(JSON.parse(sessionStorage.getItem(key) ?? '{}'));
  } catch { return incoming; }
}