// Builds campaign links for the storefront without touching checkout or payment logic.
// Existing parameters are preserved exactly as written, so nested queries and
// already-encoded values are never re-encoded or dropped.

import { addonNames, storeProductIds } from '@/lib/checkout-rules';
import { SITE_ORIGIN } from '@/lib/site-origin';

export type CampaignPreset = {
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_content?: string;
  utm_term?: string;
  src?: string;
  extra?: { key: string; value: string }[];
};

export type ConflictMode = 'keep' | 'replace';

// Prepared for TikTok Ads; campaign identities are expanded by TikTok on click.
export function defaultCampaignPreset(): CampaignPreset {
  return {
    utm_source: 'tiktok',
    utm_campaign: '__CAMPAIGN_NAME__|__CAMPAIGN_ID__',
    utm_medium: '__AID_NAME__|__AID__',
    utm_content: '__CID_NAME__|__CID__',
    utm_term: '__PLACEMENT__',
    src: '',
    extra: [
      { key: 'utm_id', value: '__CAMPAIGN_ID__' },
      { key: 'cname', value: '__CAMPAIGN_NAME__|__CAMPAIGN_ID__' },
      { key: 'adname', value: '__AID_NAME__|__AID__' },
      { key: 'search', value: '__CID_NAME__|__CID__' },
    ],
  };
}

export type CampaignLinkResult =
  | { ok: true; url: string; added: string[]; kept: string[]; replaced: string[]; warnings: string[] }
  | { ok: false; error: string };

const PRESET_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'src'] as const;
const SAFE_KEY = /^[A-Za-z][A-Za-z0-9_.-]{0,39}$/;

function splitRaw(raw: string) {
  const hashAt = raw.indexOf('#');
  const beforeHash = hashAt >= 0 ? raw.slice(0, hashAt) : raw;
  const hash = hashAt >= 0 ? raw.slice(hashAt) : '';
  const queryAt = beforeHash.indexOf('?');
  return {
    base: queryAt >= 0 ? beforeHash.slice(0, queryAt) : beforeHash,
    search: queryAt >= 0 ? beforeHash.slice(queryAt + 1) : '',
    hash,
  };
}

function pairKey(rawPair: string) {
  const eq = rawPair.indexOf('=');
  const raw = eq >= 0 ? rawPair.slice(0, eq) : rawPair;
  try { return decodeURIComponent(raw); } catch { return raw; }
}

function presetEntries(preset: CampaignPreset): { key: string; value: string }[] {
  const out: { key: string; value: string }[] = [];
  for (const key of PRESET_KEYS) {
    const value = (preset[key] ?? '').trim();
    if (value) out.push({ key, value });
  }
  for (const pair of preset.extra ?? []) {
    const key = pair.key.trim(), value = pair.value.trim();
    if (!key && !value) continue;
    if (!SAFE_KEY.test(key)) continue;
    if (!value) continue;
    if (out.some(e => e.key.toLowerCase() === key.toLowerCase())) continue;
    out.push({ key, value });
  }
  return out;
}

export function buildCampaignLink(rawUrl: string, preset: CampaignPreset, mode: ConflictMode = 'keep'): CampaignLinkResult {
  const raw = rawUrl.trim();
  if (!raw) return { ok: false, error: 'Informe o link que deseja usar.' };

  let parsed: URL;
  try { parsed = new URL(raw); } catch {
    return { ok: false, error: 'Link inválido. Use o endereço completo, começando com https://.' };
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return { ok: false, error: 'Só links de site (https://) podem receber parâmetros.' };
  }

  const invalidExtra = (preset.extra ?? []).find(p => p.key.trim() && !SAFE_KEY.test(p.key.trim()));
  if (invalidExtra) return { ok: false, error: `Nome de parâmetro inválido: ${invalidExtra.key.trim()}. Use letras, números, ponto, hífen ou underline.` };

  const { base, search, hash } = splitRaw(raw);
  const pairs = search.split('&').filter(Boolean);
  const entries = presetEntries(preset);
  const added: string[] = [], kept: string[] = [], replaced: string[] = [], warnings: string[] = [];

  for (const entry of entries) {
    const index = pairs.findIndex(p => pairKey(p).toLowerCase() === entry.key.toLowerCase());
    if (index < 0) {
      pairs.push(`${encodeURIComponent(entry.key)}=${encodeURIComponent(entry.value)}`);
      added.push(entry.key);
      continue;
    }
    if (mode === 'keep') { kept.push(entry.key); continue; }
    const existingPair = pairs[index];
    if (existingPair === undefined) continue;
    const eq = existingPair.indexOf('=');
    const rawKey = existingPair.slice(0, eq >= 0 ? eq : existingPair.length);
    pairs[index] = `${rawKey}=${encodeURIComponent(entry.value)}`;
    replaced.push(entry.key);
  }

  const seen = new Map<string, number>();
  for (const pair of pairs) {
    const key = pairKey(pair).toLowerCase();
    seen.set(key, (seen.get(key) ?? 0) + 1);
  }
  for (const [key, count] of seen) if (count > 1) warnings.push(`O link tem o parâmetro ${key} mais de uma vez.`);
  for (const entry of entries) if (/\{\{|\}\}/.test(entry.value)) warnings.push(`${entry.key} ainda tem macro não resolvida ({{...}}).`);
  if (![SITE_ORIGIN, 'https://www.luzevela.com', 'https://dingobel.lovable.app', 'https://www.hodingobel.site', 'https://hodingobel.site'].includes(parsed.origin)) warnings.push('Este link usa um domínio diferente dos endereços conhecidos da loja.');

  return { ok: true, url: base + (pairs.length ? `?${pairs.join('&')}` : '') + hash, added, kept, replaced, warnings };
}

export function storeCampaignTargets(origin: string): { label: string; url: string }[] {
  return [
    { label: 'Página inicial', url: `${origin}/` },
    ...storeProductIds.map(id => ({ label: addonNames[id], url: `${origin}/produto/${id}` })),
  ];
}
