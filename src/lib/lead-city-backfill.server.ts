import { cleanCity, cleanRegion, cleanUf } from "@/lib/lead-city";
import { lookupCity } from "@/lib/geo-city.server";

// Server-only: fills cities for visitors recorded before the city was resolved.
// Runs in bounded batches from the scheduled job so the history catches up without flooding the lookup services.
const BATCH = 15;
const GAP_MS = 250;

export async function backfillLeadCities(limit = BATCH) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const retryBefore = new Date(Date.now() - 5 * 60_000).toISOString();
  const { data: rows, error } = await supabaseAdmin.from("leads")
    .select("id, ip, country, draft")
    .is("city", null)
    .or(`city_checked_at.is.null,city_checked_at.lt.${retryBefore}`)
    .order("city_checked_at", { ascending: true, nullsFirst: true })
    .order("last_activity", { ascending: false })
    .limit(limit);
  if (error) return { filled: 0, looked: 0, failed: true };
  let filled = 0, looked = 0;
  for (const row of rows ?? []) {
    const draft = (row.draft && typeof row.draft === "object" ? row.draft : {}) as Record<string, string>;
    const typed = cleanCity(draft['city']);
    if (typed) {
      await supabaseAdmin.from("leads").update({ city: typed, region: cleanUf(draft['state']), city_source: "digitado" }).eq("id", row.id);
      filled++; continue;
    }
    if (!row.ip) continue;
    const { data: known } = await supabaseAdmin.from("leads").select("city, region, country, city_source")
      .eq("ip", row.ip).not("city", "is", null).neq("id", row.id).limit(5);
    const reuse = (known ?? []).find(k => k.city_source !== "digitado");
    const reused = cleanCity(reuse?.city);
    if (reused) {
      await supabaseAdmin.from("leads").update({ city: reused, region: cleanRegion(reuse?.region), city_source: "reuso", ...(row.country || !reuse?.country ? {} : { country: reuse.country }) }).eq("id", row.id);
      filled++; continue;
    }
    looked++;
    const info = await lookupCity(row.ip);
    if (info) {
      await supabaseAdmin.from("leads").update({ city: info.city, region: info.region, city_source: "ip", ...(row.country ? {} : { country: info.country }) }).eq("id", row.id);
      filled++;
    } else {
      await supabaseAdmin.from("leads").update({ city_checked_at: new Date().toISOString() }).eq("id", row.id);
    }
    await new Promise(r => setTimeout(r, GAP_MS));
  }
  return { filled, looked };
}
