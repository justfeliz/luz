import { INTEGRATION_KEYS, ACTIVE_TRACKER_KEY } from './integration-settings';

// Panel values override project secrets by being applied onto process.env before each request.
const original: Record<string, string | undefined> = {};
let originalsCaptured = false;
// Worker secrets arrive with the request, not when this module is evaluated.
function captureProjectSecrets() {
  if (originalsCaptured) return;
  for (const { key } of INTEGRATION_KEYS) original[key] = process.env[key];
  originalsCaptured = true;
}
let loadedAt = 0;
let inflight: Promise<void> | null = null;

export function invalidateIntegrationSettings() { loadedAt = 0; }

export async function applyIntegrationSettings() {
  captureProjectSecrets();
  if (Date.now() - loadedAt < 30_000) return;
  inflight ??= (async () => {
    try {
      const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
      const { data, error } = await supabaseAdmin.from('integration_settings').select('key,value');
      if (error) return;
      const map = new Map((data ?? []).map(r => [r.key, r.value]));
      for (const { key } of INTEGRATION_KEYS) {
        const v = map.get(key)?.trim() || original[key];
        if (v) process.env[key] = v; else delete process.env[key];
      }
      const tracker = map.get(ACTIVE_TRACKER_KEY)?.trim();
      if (tracker) process.env[ACTIVE_TRACKER_KEY] = tracker; else delete process.env[ACTIVE_TRACKER_KEY];
      loadedAt = Date.now();
    } finally { inflight = null; }
  })();
  await inflight;
}

export const panelOverrides = async () => {
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const { data, error } = await supabaseAdmin.from('integration_settings').select('key,updated_at');
  if (error) throw new Error('Não foi possível consultar as chaves das integrações.');
  return data ?? [];
};
export const hasProjectSecret = (key: string) => { captureProjectSecrets(); return !!original[key]; };
