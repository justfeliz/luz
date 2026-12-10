import { cleanCity, cleanRegion, type CityInfo } from "@/lib/lead-city";

// Server-only: resolves a visitor IP to a city. Several services are tried because some
// refuse requests that do not come from a normal browser.
type Raw = { city?: string | null; region?: string | null; country?: string | null };
type Provider = { name: string; url: (ip: string) => string; headers?: Record<string, string>; read: (d: unknown) => Raw | null };

const PROVIDERS: Provider[] = [
  {
    name: "keycdn",
    url: ip => `https://tools.keycdn.com/geo.json?host=${encodeURIComponent(ip)}`,
    headers: { "User-Agent": "keycdn-tools:https://tokmare.shop" },
    read: d => {
      const g = (d as { data?: { geo?: { city?: string; region_code?: string; region_name?: string; country_code?: string } } })?.data?.geo;
      return g ? { city: g.city ?? null, region: g.region_code ?? g.region_name ?? null, country: g.country_code ?? null } : null;
    },
  },
  {
    name: "ip-api",
    url: ip => `http://ip-api.com/json/${encodeURIComponent(ip)}?fields=status,city,regionName,countryCode`,
    read: d => {
      const r = d as { status?: string; city?: string; regionName?: string; countryCode?: string };
      return r?.status === "success" ? { city: r.city ?? null, region: r.regionName ?? null, country: r.countryCode ?? null } : null;
    },
  },
  {
    name: "ipwho",
    url: ip => `https://ipwho.is/${encodeURIComponent(ip)}?fields=city,region_code,country_code,success`,
    read: d => {
      const r = d as { success?: boolean; city?: string; region_code?: string; country_code?: string };
      return r?.success ? { city: r.city ?? null, region: r.region_code ?? null, country: r.country_code ?? null } : null;
    },
  },
];

const TIMEOUT_MS = 2500;

export async function lookupCity(ip: string): Promise<CityInfo | null> {
  const failed: string[] = [];
  for (const p of PROVIDERS) {
    try {
      const r = await fetch(p.url(ip), { ...(p.headers ? { headers: p.headers } : {}), signal: AbortSignal.timeout(TIMEOUT_MS) });
      if (!r.ok) { failed.push(`${p.name}=${r.status}`); continue; }
      const raw = p.read(await r.json());
      const city = cleanCity(raw?.city);
      if (city) {
        const country = (raw?.country ?? "").trim().toUpperCase().slice(0, 2);
        return { city, region: cleanRegion(raw?.region), country: country || null, source: "ip" };
      }
      failed.push(`${p.name}=sem-cidade`);
    } catch (e) {
      failed.push(`${p.name}=${e instanceof Error ? e.name : "erro"}`);
    }
  }
  console.error("Falha ao localizar cidade por IP", { failed: failed.join(",") });
  return null;
}
