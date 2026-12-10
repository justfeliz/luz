import { trackLead } from "@/lib/leads.functions";
import { browserAdvertisingAllowed } from './advertising-region';
import { captureUtmifyTracking } from './utmify-tracking';

type Extra = { product?: string; name?: string; phone?: string; email?: string; order_id?: string };
const KEY = "maxforca-lead";

export function leadId() {
  let id = localStorage.getItem(KEY);
  if (!id) { id = crypto.randomUUID(); localStorage.setItem(KEY, id); }
  return id;
}

const SECRET_KEY = "maxforca-lead-secret";
// Private per-browser secret proving this visitor owns their lead id.
export function leadSecret() {
  let v = localStorage.getItem(SECRET_KEY);
  if (!v || !/^[a-f0-9]{64}$/.test(v)) {
    v = Array.from(crypto.getRandomValues(new Uint8Array(32)), b => b.toString(16).padStart(2, "0")).join("");
    localStorage.setItem(SECRET_KEY, v);
  }
  return v;
}
function resetLead() { try { localStorage.removeItem(KEY); localStorage.removeItem(SECRET_KEY); } catch { /* ignore */ } }

const ATTR_KEY = "maxforca-attr";

// First-touch attribution is saved so ttclid/UTMs survive navigation to /checkout (no query string there).
function attribution() {
  const p = new URLSearchParams(location.search);
  const pick = (...k: string[]) => k.map(x => p.get(x)).find(Boolean) ?? undefined;
  const now: Record<string, string | undefined> = {
    source: pick("utm_source"), campaign: pick("utm_campaign", "campaign_name"),
    adset: pick("utm_term", "adset_name", "adgroup_name"), ad: pick("utm_content", "ad_name"),
    ttclid: pick("ttclid"), click_id: pick("click_id", "clickid", "fbclid", "gclid"),
    landing: location.pathname + location.search,
  };
  let saved: Record<string, string> = {};
  try { saved = JSON.parse(localStorage.getItem(ATTR_KEY) ?? "{}"); } catch { /* ignore */ }
  const hasNew = Object.entries(now).some(([k, v]) => k !== "landing" && v && !saved[k]);
  if (!saved["landing"] || hasNew) {
    for (const [k, v] of Object.entries(now)) if (v && !saved[k]) saved[k] = v;
    try { localStorage.setItem(ATTR_KEY, JSON.stringify(saved)); } catch { /* ignore */ }
  }
  return saved;
}

type Status = "visitou" | "checkout" | "endereco" | "pix";
let last: Status = "visitou";
let page = "";
let draft: Record<string, string> | undefined;
let timer: ReturnType<typeof setTimeout> | undefined;
let beat: ReturnType<typeof setInterval> | undefined;
let lastInteraction = 0;
let lastDraftSend = 0;

// TikTok's browser id cookie only exists where the pixel was allowed to load; it improves Events API matching.
function tikTokBrowserId() {
  const v = /(?:^|;\s*)_ttp=([^;]+)/.exec(document.cookie)?.[1];
  return v && /^[A-Za-z0-9._|-]{1,200}$/.test(v) ? v : undefined;
}

// One report in flight at a time: overlapping requests could land out of order and
// replace newer typed text with older text in the admin. Pending extras are merged.
let inFlight = false;
let pending: Extra | null = null;
function send(extra: Extra = {}) {
  if (inFlight) { pending = { ...(pending ?? {}), ...extra }; return; }
  inFlight = true;
  const done = () => {
    inFlight = false;
    if (pending) { const next = pending; pending = null; send(next); }
  };
  try {
    void browserAdvertisingAllowed().then(allowed => {
      const attrs = attribution();
      if (!allowed) {
        delete attrs['ttclid'];
        delete attrs['click_id'];
        attrs['landing'] = location.pathname;
        try { localStorage.setItem(ATTR_KEY, JSON.stringify(attrs)); } catch { /* best effort */ }
      }
      return trackLead({ data: { id: leadId(), secret: leadSecret(), status: last, ...attrs, ...extra, ...(allowed ? { ttp: tikTokBrowserId() } : {}), advertising_blocked: !allowed, page: page || undefined, draft, activity_at: lastInteraction || Date.now() } }).then(r => { if (r && 'reset' in r && r.reset) resetLead(); });
    }).catch(() => {}).finally(done);
  } catch { done(); /* never break the store */ }
}

function heartbeat() {
  if (beat) return;
  lastInteraction = Date.now();
  let lastReport = lastInteraction;
  const interact = () => {
    lastInteraction = Date.now();
    if (lastInteraction - lastReport >= 5000) { lastReport = lastInteraction; send(); }
  };
  for (const event of ['pointerdown', 'pointermove', 'keydown', 'input', 'scroll', 'touchstart']) {
    document.addEventListener(event, interact, { passive: true, capture: true });
  }
  // Presence: while the page is actually on screen it keeps reporting every 15s, so a
  // visitor who is reading without touching the screen stays visible in the admin.
  // A hidden or closed tab stops reporting at once and drops off after the admin's window.
  beat = setInterval(() => { if (document.visibilityState === "visible") send(); }, 15000);
}

/** Where the visitor is right now (shown live in the admin). */
export function setLeadPage(label: string) {
  if (typeof window === "undefined" || page === label) return;
  captureUtmifyTracking();
  lastInteraction = Date.now();
  page = label; send(); heartbeat();
}

/** Live checkout typing, debounced. */
export function setLeadDraft(values: Record<string, string>) {
  if (typeof window === "undefined") return;
  lastInteraction = Date.now();
  draft = Object.fromEntries(Object.entries(values).filter(([, v]) => v).map(([k, v]) => [k, k === "document" ? v.replace(/\d(?=(?:\D*\d){2})/g, "*") : v.slice(0, 200)]));
  // Leading edge: the first keystroke after a pause reaches the admin at once; bursts trail by 1s to keep database load low during checkout.
  clearTimeout(timer);
  if (Date.now() - lastDraftSend > 2000) { lastDraftSend = Date.now(); send(); }
  else timer = setTimeout(() => { lastDraftSend = Date.now(); send(); }, 1000);
}

export function track(status: Status, extra: Extra = {}) {
  if (typeof window === "undefined") return;
  captureUtmifyTracking();
  lastInteraction = Date.now();
  last = status; send(extra); heartbeat();
}
