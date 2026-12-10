/** No-banner route: only a known, non-consent region permits advertising. */
const BLOCKED = new Set('AT,BE,BG,HR,CY,CZ,DK,EE,FI,FR,DE,GR,HU,IE,IT,LV,LT,LU,MT,NL,PL,PT,RO,SK,SI,ES,SE,IS,LI,NO,GB,CH,RE,GP,MQ,GF,YT,MF,AX,CA,XX,T1'.split(','));
export function advertisingRegionAllowed(country?: string | null) {
  return typeof country === 'string' && /^[A-Z]{2}$/i.test(country) && !BLOCKED.has(country.toUpperCase());
}

export function browserAdvertisingOptOut() {
  if (typeof navigator === 'undefined') return true;
  if ((navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl) return true;
  try { return JSON.parse(localStorage.getItem('cookie_consent_advertising') ?? 'null')?.choice === 'denied'; }
  catch { return false; }
}

let region: Promise<boolean> | undefined;
export async function browserAdvertisingAllowed() {
  if (typeof window === 'undefined' || browserAdvertisingOptOut()) return false;
  region ??= (async () => {
    try {
      const response = await fetch('/cdn-cgi/trace', { signal: AbortSignal.timeout(2000) });
      if (response.ok) {
        const trace = await response.text();
        const host = /^h=(.+)$/m.exec(trace)?.[1]?.trim().toLowerCase().replace(/:\d+$/, '');
        if (host) return host === location.hostname && advertisingRegionAllowed(/^loc=([A-Z0-9]{2})$/m.exec(trace)?.[1]);
      }
      // Vercel has no Cloudflare trace; its server returns the visitor's edge country.
      const fallback = await fetch('/__geo', { signal: AbortSignal.timeout(2000), cache: 'no-store' });
      if (!fallback.ok) return false;
      const info = await fallback.json() as { host?: unknown; loc?: unknown };
      return info.host === location.hostname && typeof info.loc === 'string' && advertisingRegionAllowed(info.loc);
    } catch { return false; }
  })();
  return await region && !browserAdvertisingOptOut();
}