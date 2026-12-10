// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { advertisingRegionAllowed } from '@/lib/advertising-region';

describe('TikTok no-banner advertising permission', () => {
  beforeEach(() => {
    vi.resetModules(); localStorage.clear();
    Object.defineProperty(navigator, 'globalPrivacyControl', { value: false, configurable: true });
  });
  it('permits a known Brazilian visitor', () => { expect(advertisingRegionAllowed('BR')).toBe(true); });
  it.each(['DE','GB','CH','CA','GF','XX','T1',null,undefined,''])('blocks consent or unknown country %s', country => { expect(advertisingRegionAllowed(country)).toBe(false); });
  it('blocks an unresolved location rather than assuming Brazil', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('Unavailable')));
    const { browserAdvertisingAllowed } = await import('@/lib/advertising-region');
    expect(await browserAdvertisingAllowed()).toBe(false);
  });
  it('blocks a trace belonging to a different host', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('h=other.example\nloc=BR')));
    const { browserAdvertisingAllowed } = await import('@/lib/advertising-region');
    expect(await browserAdvertisingAllowed()).toBe(false);
  });
  it('respects Global Privacy Control even in Brazil', async () => {
    Object.defineProperty(navigator, 'globalPrivacyControl', { value: true, configurable: true });
    const { browserAdvertisingAllowed } = await import('@/lib/advertising-region');
    expect(await browserAdvertisingAllowed()).toBe(false);
  });
  it('permits Brazil through Vercel when the Cloudflare trace is absent', async () => {
    vi.stubGlobal('fetch', vi.fn()
      .mockResolvedValueOnce(new Response('', { status: 404 }))
      .mockResolvedValueOnce(Response.json({ host: location.hostname, loc: 'BR' })));
    const { browserAdvertisingAllowed } = await import('@/lib/advertising-region');
    expect(await browserAdvertisingAllowed()).toBe(true);
  });
  it.each(['DE', null])('keeps Vercel advertising blocked for country %s', async country => {
    vi.stubGlobal('fetch', vi.fn()
      .mockResolvedValueOnce(new Response('<html>Not found</html>'))
      .mockResolvedValueOnce(Response.json({ host: location.hostname, loc: country })));
    const { browserAdvertisingAllowed } = await import('@/lib/advertising-region');
    expect(await browserAdvertisingAllowed()).toBe(false);
  });
  it('rejects a Vercel region response for another host', async () => {
    vi.stubGlobal('fetch', vi.fn()
      .mockResolvedValueOnce(new Response('', { status: 404 }))
      .mockResolvedValueOnce(Response.json({ host: 'other.example', loc: 'BR' })));
    const { browserAdvertisingAllowed } = await import('@/lib/advertising-region');
    expect(await browserAdvertisingAllowed()).toBe(false);
  });
});