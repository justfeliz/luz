// Keys an admin may set in the panel. Values are never sent back to the browser.
export const INTEGRATION_KEYS = [
  { key: 'TIKTOK_PIXEL_ID', label: 'TikTok · Pixel ID', group: 'TikTok' },
  { key: 'TIKTOK_ACCESS_TOKEN', label: 'TikTok · Token de eventos', group: 'TikTok' },
  { key: 'UTMIFY_API_TOKEN', label: 'UTMify · Token da API', group: 'UTMify' },
  { key: 'FRUITFY_API_TOKEN', label: 'FruitFy · API Token', group: 'Pix (FruitFy)' },
  { key: 'FRUITFY_STORE_ID', label: 'FruitFy · Store-Id', group: 'Pix (FruitFy)' },
  { key: 'TRACKFINDER_WEBHOOK_KEY', label: 'TrackFinder · Webhook Key', group: 'Rastreio' },
  { key: 'DIALOG_WEBHOOK_URL', label: 'Dialog · Link do webhook', group: 'Rastreio' },
] as const;
export type IntegrationKey = (typeof INTEGRATION_KEYS)[number]['key'];
export const isIntegrationKey = (k: unknown): k is IntegrationKey => INTEGRATION_KEYS.some(i => i.key === k);

// Which tracking service receives paid orders. Unset keeps sending to both.
export const TRACKERS = [
  { id: 'trackfinder', label: 'TrackFinder' },
  { id: 'dialog', label: 'Dialog' },
  { id: 'ambos', label: 'Os dois' },
  { id: 'nenhum', label: 'Nenhum' },
] as const;
export type TrackerChoice = (typeof TRACKERS)[number]['id'];
export const ACTIVE_TRACKER_KEY = 'ACTIVE_TRACKER';
export const isTrackerChoice = (v: unknown): v is TrackerChoice => TRACKERS.some(t => t.id === v);
export const trackerEnabled = (choice: string | undefined, service: 'trackfinder' | 'dialog') => {
  const c = isTrackerChoice(choice) ? choice : 'ambos';
  return c === 'ambos' || c === service;
};
