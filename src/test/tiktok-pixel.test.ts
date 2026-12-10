// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/tiktok-pixel.functions', () => ({ getTikTokPixelId: vi.fn().mockResolvedValue({ id: 'TESTPIXEL123' }) }));

describe('TikTok funnel events are complete and never duplicated', () => {
  beforeEach(() => {
    vi.resetModules();
    delete window.ttq;
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(`h=${location.host}\nloc=BR`)));
  });

  it('sends each funnel action including repeated checkout actions', async () => {
    const { ttEvent } = await import('@/lib/tiktok-pixel');
    ttEvent('ViewContent', { value: 68.95, quantity: 1 });
    ttEvent('InitiateCheckout', { value: 68.95, quantity: 1 });
    ttEvent('InitiateCheckout', { value: 68.95, quantity: 1 });
    ttEvent('InitiateCheckout', { value: 137.90, quantity: 2 });
    ttEvent('InitiateCheckout', { value: 68.95, quantity: 1 });
    await vi.waitFor(() => expect(window.ttq).toBeDefined());
    const calls = Array.from(window.ttq as unknown as unknown[][]).filter(call => call[0] === 'track');
    expect(calls).toHaveLength(5);
  });

  it('deduplicates purchases by order and rejects purchases without an id', async () => {
    const { ttEvent } = await import('@/lib/tiktok-pixel');
    ttEvent('Purchase');
    ttEvent('Purchase', { eventId: 'paid-order-1' });
    ttEvent('Purchase', { eventId: 'paid-order-1' });
    ttEvent('Purchase', { eventId: 'paid-order-2' });
    await vi.waitFor(() => expect(window.ttq).toBeDefined());
    const calls = Array.from(window.ttq as unknown as unknown[][]).filter(call => call[0] === 'track');
    expect(calls).toHaveLength(2);
  });
  it('sends contact matching only as SHA-256 hashes', async () => {
    const { ttIdentify } = await import('@/lib/tiktok-pixel');
    const { sha256 } = await import('@/lib/tiktok-hash');
    ttIdentify({ email: ' Audit@Example.com', phone: '(51) 99490-2908' });
    await vi.waitFor(() => expect(Array.from(window.ttq as unknown as unknown[][] ?? []).some(c => c[0] === 'identify')).toBe(true));
    const call = Array.from(window.ttq as unknown as unknown[][]).find(c => c[0] === 'identify');
    expect(call?.[1]).toEqual({ email: await sha256('audit@example.com'), phone_number: await sha256('+5551994902908') });
  });
});