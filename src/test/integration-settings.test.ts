import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ select: vi.fn() }));
vi.mock('@/integrations/supabase/client.server', () => ({ supabaseAdmin: { from: () => ({ select: mocks.select }) } }));

describe('integration settings request-time secrets', () => {
  beforeEach(() => { vi.resetModules(); mocks.select.mockReset(); vi.stubEnv('TIKTOK_PIXEL_ID', undefined); });
  afterEach(() => vi.unstubAllEnvs());

  it('detects project credentials injected after the module loads', async () => {
    const settings = await import('@/lib/integration-settings.server');
    vi.stubEnv('TIKTOK_PIXEL_ID', 'test-project-pixel');
    expect(settings.hasProjectSecret('TIKTOK_PIXEL_ID')).toBe(true);
  });

  it('restores the original project value after the panel override is removed', async () => {
    const settings = await import('@/lib/integration-settings.server');
    vi.stubEnv('TIKTOK_PIXEL_ID', 'test-project-pixel');
    mocks.select.mockResolvedValueOnce({ data: [{ key: 'TIKTOK_PIXEL_ID', value: 'test-panel-pixel' }], error: null });
    await settings.applyIntegrationSettings();
    expect(process.env['TIKTOK_PIXEL_ID']).toBe('test-panel-pixel');
    settings.invalidateIntegrationSettings();
    mocks.select.mockResolvedValueOnce({ data: [], error: null });
    await settings.applyIntegrationSettings();
    expect(process.env['TIKTOK_PIXEL_ID']).toBe('test-project-pixel');
  });

  it('rejects a failed settings read rather than reporting no saved keys', async () => {
    const settings = await import('@/lib/integration-settings.server');
    mocks.select.mockResolvedValueOnce({ data: null, error: { message: 'unavailable' } });
    await expect(settings.panelOverrides()).rejects.toThrow('Não foi possível consultar');
  });
});