// TikTok advanced matching: normalize then SHA-256 (hex, lowercase) as the Events API requires.
export const normalizeEmail = (v?: string | null) => { const e = (v ?? '').trim().toLowerCase(); return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) ? e : ''; };
export function normalizePhone(v?: string | null) {
  let d = (v ?? '').replace(/\D/g, '');
  if (d.length === 10 || d.length === 11) d = `55${d}`;
  return (d.length === 12 || d.length === 13) && d.startsWith('55') ? `+${d}` : '';
}
export async function sha256(v: string) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(v));
  return Array.from(new Uint8Array(buf), b => b.toString(16).padStart(2, '0')).join('');
}
export async function hashedMatch(c: { email?: string | null | undefined; phone?: string | null | undefined; externalId?: string | null | undefined }) {
  const out: Record<string, string> = {};
  const e = normalizeEmail(c.email); if (e) out['email'] = await sha256(e);
  const p = normalizePhone(c.phone); if (p) out['phone'] = await sha256(p);
  if (c.externalId) out['external_id'] = await sha256(c.externalId.trim());
  return out;
}
