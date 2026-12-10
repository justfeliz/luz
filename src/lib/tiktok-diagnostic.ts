const SAFE_KEYS = new Set(['code', 'message', 'status', 'http_status', 'event', 'event_name', 'event_time', 'event_source', 'event_source_id', 'event_id', 'currency', 'value', 'quantity', 'content_type', 'content_id', 'contents', 'properties', 'data', 'events', 'response', 'responses', 'request', 'requests', 'request_id', 'test_event_code']);
const PRIVATE_KEYS = new Set(['user', 'user_data', 'customer', 'address', 'email', 'phone', 'ip', 'user_agent', 'ttclid', 'click_id', 'token', 'access_token', 'authorization', 'access-token', 'cookie', 'url', 'landing', 'page']);

export function sanitizeTestLogs(raw: string) {
  const parsed: unknown = JSON.parse(raw);
  if (!parsed || typeof parsed !== 'object') throw new Error('Cole um objeto ou uma lista JSON de registros.');
  const clean = (value: unknown, depth = 0): unknown => {
    if (depth > 12) return '[limite de profundidade]';
    if (Array.isArray(value)) return value.slice(0, 100).map(v => clean(v, depth + 1));
    if (value && typeof value === 'object') {
      const out: Record<string, unknown> = {};
      for (const [key, item] of Object.entries(value)) {
        const lower = key.toLowerCase();
        if (PRIVATE_KEYS.has(lower)) { out[`has_${lower.replace(/[^a-z_]/g, '')}`] = Boolean(item); continue; }
        if (lower.startsWith('has_') && typeof item === 'boolean' || lower === 'message_present' && typeof item === 'boolean') { out[lower] = item; continue; }
        if (!SAFE_KEYS.has(lower)) continue;
        // Never echo arbitrary provider messages or credential-like identifiers.
        if (lower === 'message') { out['message_present'] = Boolean(item); continue; }
        if (['event_id', 'request_id', 'test_event_code'].includes(lower)) { out[`has_${lower}`] = Boolean(item); continue; }
        if (lower === 'event_source_id') { out['has_event_source_id'] = Boolean(item); continue; }
        if (typeof item === 'string') {
          out[lower] = /^(?:Purchase|CompletePayment|ViewContent|InitiateCheckout|PlaceAnOrder|AddPaymentInfo|BRL|USD|EUR|web|product|success|error|approved|pending|\d{1,12})$/.test(item) ? item : '[texto removido]';
        } else out[lower] = clean(item, depth + 1);
      }
      return out;
    }
    if (typeof value === 'string') return /^(?:Purchase|CompletePayment|ViewContent|InitiateCheckout|PlaceAnOrder|AddPaymentInfo|BRL|USD|EUR|web|product|success|error|approved|pending)$/.test(value) ? value : '[texto removido]';
    return typeof value === 'number' || typeof value === 'boolean' || value === null ? value : null;
  };
  return JSON.stringify(clean(parsed), null, 2);
}

export const PURCHASE_EVENT = 'Purchase' as const;
export const paidEventId = (orderId: string) => `paid-${orderId}`;

export function tikTokResponseSummary(raw: string | null) {
  if (!raw) return { accepted: false, label: 'Sem resposta registrada' };
  if (raw === 'ok') return { accepted: true, label: 'Aceito pelo TikTok (registro anterior)' };
  try {
    const r = JSON.parse(raw) as { accepted?: boolean; http?: number; code?: number; request_id?: string; mode?: string };
    return { accepted: r.accepted === true && r.mode !== 'test', label: `HTTP ${r.http ?? '—'} · código ${r.code ?? '—'} · ${r.accepted ? 'Aceito' : 'Não aceito'}${r.request_id ? ` · referência ${r.request_id}` : ''}` };
  } catch { return { accepted: false, label: raw }; }
}