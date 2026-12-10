// City resolution for visitors. Pure and browser-safe: no network, no env, so the rules can be tested directly.

/** How long to wait before asking an external service for a missing city again. */
export const CITY_RETRY_MS = 5 * 60_000;

export type CitySource = "ip" | "digitado" | "reuso";
export type CityInfo = { city: string; region: string | null; country: string | null; source: CitySource };

const UF = new Set(["AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS", "MG", "PA", "PB", "PR", "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC", "SP", "SE", "TO"]);

// "Lloooollooooooooooo" is typing noise, not a city.
const REPEATED = /(.)\1{3,}/u;
const CITY_NAME = /^[\p{L}][\p{L} .'-]{1,59}$/u;

export function cleanCity(value?: string | null): string | null {
  const t = (value ?? "").normalize("NFC").trim().replace(/\s+/g, " ");
  if (t.length < 2 || REPEATED.test(t) || !CITY_NAME.test(t)) return null;
  return t;
}

export function cleanUf(value?: string | null): string | null {
  const t = (value ?? "").trim().toUpperCase();
  return UF.has(t) ? t : null;
}

/** Region as the panel shows it: "MG" when it is a state code, otherwise the full name. */
export function cleanRegion(value?: string | null): string | null {
  return cleanUf(value) ?? cleanCity(value);
}

export type CityPlan =
  | { action: "skip" }
  | { action: "typed"; city: string; region: string | null }
  | { action: "lookup" }
  | { action: "wait" };

export type CityPlanInput = {
  city?: string | null;
  draftCity?: string | null;
  draftRegion?: string | null;
  hasIp: boolean;
  lastCheck?: number | null;
  now: number;
};

/**
 * What to do about a visitor's city: keep it, take the one typed in the address form,
 * ask a service (throttled), or leave it alone for now.
 */
export function planCityFill(i: CityPlanInput): CityPlan {
  if (cleanCity(i.city)) return { action: "skip" };
  const typed = cleanCity(i.draftCity);
  if (typed) return { action: "typed", city: typed, region: cleanUf(i.draftRegion) };
  if (!i.hasIp) return { action: "wait" };
  if (i.lastCheck === undefined || i.lastCheck === null || i.now - i.lastCheck >= CITY_RETRY_MS) return { action: "lookup" };
  return { action: "wait" };
}
