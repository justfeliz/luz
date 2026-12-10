import { hashedMatch } from './tiktok-hash';
import { getTikTokPixelId } from "@/lib/tiktok-pixel.functions";
import { PURCHASE_EVENT } from './tiktok-diagnostic';
import { orderProduct } from './order-product';
import { fbEvent } from './meta-pixel';
import { browserAdvertisingAllowed, browserAdvertisingOptOut } from './advertising-region';

type TTQ = { track: (e: string, p?: Record<string, unknown>, o?: Record<string, unknown>) => void; page: () => void; load: (id: string) => void; identify: (p: Record<string, string>) => void; [k: string]: unknown };
declare global { interface Window { ttq?: TTQ; TiktokAnalyticsObject?: string } }

let ready: Promise<boolean> | null = null;
const queue: Array<() => void> = [];

function inject(id: string) {
  /* eslint-disable */
  // Official TikTok base code
  (function (w: any, d: Document, t: string) {
    w.TiktokAnalyticsObject = t; const ttq = (w[t] = w[t] || []);
    ttq.methods = ["page","track","identify","instances","debug","on","off","once","ready","alias","group","enableCookie","disableCookie","holdConsent","revokeConsent","grantConsent"];
    ttq.setAndDefer = function (o: any, m: string) { o[m] = function () { o.push([m].concat(Array.prototype.slice.call(arguments, 0))); }; };
    for (let i = 0; i < ttq.methods.length; i++) ttq.setAndDefer(ttq, ttq.methods[i]);
    ttq.instance = function (n: string) { const e = ttq._i[n] || []; for (let k = 0; k < ttq.methods.length; k++) ttq.setAndDefer(e, ttq.methods[k]); return e; };
    ttq.load = function (e: string, n?: any) {
      const r = "https://analytics.tiktok.com/i18n/pixel/events.js";
      ttq._i = ttq._i || {}; ttq._i[e] = []; ttq._i[e]._u = r; ttq._t = ttq._t || {}; ttq._t[e] = +new Date(); ttq._o = ttq._o || {}; ttq._o[e] = n || {};
      const s = d.createElement("script"); s.type = "text/javascript"; s.async = true; s.src = r + "?sdkid=" + e + "&lib=" + t;
      d.head.appendChild(s);
    };
    ttq.load(id); ttq.page();
  })(window, document, "ttq");
  /* eslint-enable */
}

function init() {
  if (!ready) ready = (async () => {
    if (!(await browserAdvertisingAllowed())) return false;
    const { id } = await getTikTokPixelId();
    if (!id) return false;
    inject(id);
    return true;
  })().catch(() => false);
  return ready;
}

const PRODUCT = { content_id: "capacete-norisk-ls2", content_type: "product", content_name: "Capacete Norisk / LS2" };

// Guarda cada evento já enviado para que o mesmo evento nunca saia duas vezes.
const sentEvents = new Set<string>();

// Advanced matching: contact data leaves the browser only normalized and SHA-256 hashed.
export function ttIdentify(customer: { email?: string; phone?: string }) {
  if (typeof window === "undefined" || browserAdvertisingOptOut()) return;
  void hashedMatch(customer).then(m => {
    if (!m['email'] && !m['phone']) return;
    queue.push(() => { if (!browserAdvertisingOptOut()) window.ttq?.identify({ ...(m['email'] ? { email: m['email'] } : {}), ...(m['phone'] ? { phone_number: m['phone'] } : {}) }); });
    void init().then(ok => { if (!ok) { queue.length = 0; return; } while (queue.length) queue.shift()?.(); });
  }).catch(() => {});
}

export function ttEvent(event: "ViewContent" | "InitiateCheckout" | typeof PURCHASE_EVENT, opts: { value?: number; quantity?: number; eventId?: string; productOption?: string } = {}) {
  if (typeof window === "undefined") return;
  if (browserAdvertisingOptOut()) return;
  // Only authoritative purchase IDs are deduplicated; repeated funnel actions remain measurable.
  const key = opts.eventId ?? `${event}:${opts.productOption ?? 'Capacete'}:${opts.value ?? ""}:${opts.quantity ?? 1}`;
  if (event === PURCHASE_EVENT && !opts.eventId) return;
  if (event === PURCHASE_EVENT && sentEvents.has(key)) return;
  { const pr = orderProduct(opts.productOption ?? 'Capacete'); fbEvent(event, { value: opts.value, quantity: opts.quantity, eventId: opts.eventId, contentId: pr.contentId, contentName: pr.name }); }
  const send = () => {
    if (browserAdvertisingOptOut()) return;
    if (event === PURCHASE_EVENT) {
      if (sentEvents.has(key)) return;
      sentEvents.add(key);
    }
    window.ttq?.track(event, {
    contents: [{ ...PRODUCT, content_id: orderProduct(opts.productOption ?? 'Capacete').contentId, content_name: orderProduct(opts.productOption ?? 'Capacete').name, quantity: opts.quantity ?? 1 }],
    ...(opts.value != null ? { value: Number(opts.value.toFixed(2)), currency: "BRL" } : {}),
  }, opts.eventId ? { event_id: opts.eventId } : undefined);
  };
  queue.push(send);
  void init().then(ok => { if (!ok) { queue.length = 0; return; } while (queue.length) { const next = queue.shift(); next?.(); } });
}
