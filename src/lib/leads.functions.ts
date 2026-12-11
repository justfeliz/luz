import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";
import { cleanCity, cleanRegion, planCityFill } from "@/lib/lead-city";
import { lookupCity } from "@/lib/geo-city.server";
import { advertisingRegionAllowed } from './advertising-region';

const RANK = ["visitou", "checkout", "endereco", "pix"] as const;
const s = (n: number) => z.string().trim().max(n).optional();
const schema = z.object({
  id: z.string().uuid(),
  secret: z.string().regex(/^[a-f0-9]{64}$/),
  status: z.enum(RANK),
  product: s(120), name: s(120), phone: s(40), email: s(160),
  source: s(120), campaign: s(200), adset: s(200), ad: s(200),
  ttclid: s(4000), click_id: s(4000), landing: s(4000),
  ttp: z.string().trim().max(200).regex(/^[A-Za-z0-9._|-]*$/).optional(),
  order_id: z.string().uuid().optional(),
  page: s(80),
  activity_at: z.number().int().nonnegative().optional(),
  advertising_blocked: z.boolean().default(true),
  draft: z.record(z.string().max(40), z.string().max(200)).optional(),
});

type Edge = { ip: string | null; country: string | null; city: string | null; region: string | null };

// Cloudflare attaches visitor location to request.cf; headers are the fallback.
function edgeInfo(): Edge {
  const req = getRequest() as Request & { cf?: { city?: string; region?: string; regionCode?: string; country?: string } };
  const h = req.headers; const cf = req.cf;
  // Requests forwarded by the Vercel deployment carry the real visitor in x-visitor-* headers.
  const v = h.get("x-visitor-ip") ? { ip: h.get("x-visitor-ip"), country: h.get("x-visitor-country"), city: h.get("x-visitor-city"), region: h.get("x-visitor-region") } : null;
  const ip = v ? v.ip : (h.get("cf-connecting-ip") ?? h.get("x-forwarded-for") ?? "").split(",")[0]?.trim() || null;
  const country = v ? v.country : cf?.country ?? h.get("cf-ipcountry") ?? h.get("x-vercel-ip-country") ?? null;
  const rawCity = v ? v.city : cf?.city ?? h.get("cf-ipcity") ?? h.get("x-vercel-ip-city");
  const region = v ? v.region : cf?.regionCode ?? h.get("cf-region-code") ?? cf?.region ?? h.get("cf-region") ?? h.get("x-vercel-ip-country-region");
  let city = rawCity;
  if (city) { try { city = decodeURIComponent(city); } catch { /* keep raw */ } }
  return { ip, country: country ?? null, city: cleanCity(city), region: cleanRegion(region) };
}

type Current = { city: string | null; country: string | null; city_checked_at: string | null } | null;

/**
 * Fields that fill a visitor's missing city: the one typed in the address form wins,
 * then a city already known for the same network address, then an external lookup (throttled).
 */
async function cityFields(opts: { current: Current; currentId: string; edge: Edge; draftCity?: string | null; draftRegion?: string | null; now: number }) {
  const plan = planCityFill({
    city: opts.current?.city ?? null,
    draftCity: opts.draftCity ?? null,
    draftRegion: opts.draftRegion ?? null,
    hasIp: !!opts.edge.ip,
    lastCheck: opts.current?.city_checked_at ? Date.parse(opts.current.city_checked_at) : null,
    now: opts.now,
  });
  if (plan.action === "skip" || plan.action === "wait") return {};
  const checked = new Date(opts.now).toISOString();
  if (plan.action === "typed") return { city: plan.city, region: plan.region, city_source: "digitado", city_checked_at: checked };
  const ip = opts.edge.ip as string;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  // A city already resolved for this network address is free and needs no external call.
  const base = supabaseAdmin.from("leads").select("city, region, country, city_source").eq("ip", ip).not("city", "is", null).limit(5);
  const { data: known } = await (opts.currentId ? base.neq("id", opts.currentId) : base);
  const reuse = (known ?? []).find(k => k.city_source !== "digitado");
  const reused = cleanCity(reuse?.city);
  const knownCountry = opts.current?.country || opts.edge.country;
  if (reused) return { city: reused, region: cleanRegion(reuse?.region), city_source: "reuso", city_checked_at: checked, ...(knownCountry || !reuse?.country ? {} : { country: reuse.country }) };
  const info = await lookupCity(ip);
  if (info) {
    const knownCountry = opts.current?.country || opts.edge.country;
    return { city: info.city, region: info.region, city_source: "ip", city_checked_at: checked, ...(knownCountry ? {} : { country: info.country }) };
  }
  // Record the attempt so heartbeats do not hammer the service.
  return { city_checked_at: checked };
}

// Public: records real visitor activity only. Never reads data back to the caller.
export const trackLead = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => schema.safeParse(input))
  .handler(async ({ data: parsed }) => {
    if (!parsed.success) return { ok: false };
    const data = parsed.data;
    try {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { data: cur } = await supabaseAdmin.from("leads").select("status, city, country, city_checked_at, secret_hash").eq("id", data.id).maybeSingle();
      const { hashToken } = await import("./checkout-rules");
      const secretHash = await hashToken(data.secret);
      // Only the browser holding the lead's secret may change it; anyone else gets a fresh lead.
      if (cur && cur.secret_hash !== secretHash) return { ok: false, reset: true };
      const { activity_at, secret, ...payload } = data; void secret;
      const clean = Object.fromEntries(Object.entries(payload).filter(([, v]) => v !== undefined && v !== ""));
      const time = Date.now();
      const now = new Date(activity_at === undefined ? time : Math.min(time, Math.max(time - 60000, activity_at))).toISOString();
      const edge = edgeInfo();
      const advertisingBlocked = data.advertising_blocked || getRequest().headers.get('sec-gpc') === '1' || !advertisingRegionAllowed(edge.country);
      clean['advertising_blocked'] = advertisingBlocked;
      if (advertisingBlocked) { delete clean['ttclid']; delete clean['ttp']; }
      const fields = await cityFields({
        current: cur ?? null, currentId: data.id, edge, now: time,
        draftCity: data.draft?.['city'] ?? null, draftRegion: data.draft?.['state'] ?? null,
      });
      if (!cur) {
        const ua = getRequest().headers.get("user-agent")?.slice(0, 300) ?? null;
        await supabaseAdmin.from("leads").insert({
          ...clean, ip: edge.ip, country: edge.country, city: edge.city, region: edge.region, ...fields,
          id: data.id, secret_hash: secretHash, status: data.status, last_activity: now, seen_at: new Date(time).toISOString(), user_agent: ua,
        });
      } else {
        const keep = RANK.indexOf(cur.status as (typeof RANK)[number]) > RANK.indexOf(data.status);
        // Attribution is first-touch: never overwrite once set.
        const { source, campaign, adset, ad, ttclid, click_id, landing, id, ...rest } = clean as Record<string, string>;
        void source; void campaign; void adset; void ad; void ttclid; void click_id; void landing; void id;
        await supabaseAdmin.from("leads").update({ ...rest, ...fields, ...(advertisingBlocked ? {ttclid:null,ttp:null} : {}), status: keep ? cur.status : data.status, last_activity: now, seen_at: new Date(time).toISOString() }).eq("id", data.id);
      }
      return { ok: true };
    } catch (e) {
      // The visitor closed the tab or navigated away while the report was in flight:
      // the row is already saved, so there is nothing to send back and no reason to fail.
      // Tracking is best-effort: a failed report must never break the visitor's page.
      if (!(e instanceof Error && (e.name === "AbortError" || e.name === "TimeoutError"))) console.error("trackLead failed", e);
      return { ok: false };
    }
  });
