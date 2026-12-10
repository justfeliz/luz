// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
vi.mock('@/lib/leads.functions', () => ({ trackLead: vi.fn().mockResolvedValue({ ok: true }) }));
vi.mock('@/lib/advertising-region', () => ({ browserAdvertisingAllowed: vi.fn().mockResolvedValue(true) }));
import { trackLead } from '@/lib/leads.functions';
import { track } from '@/lib/lead-tracker';
const activity = () => {
  const call = vi.mocked(trackLead).mock.calls.at(-1)?.[0] as { data?: { activity_at?: number } } | undefined;
  return call?.data?.activity_at;
};
describe('Real visitor activity', () => {
  it('keeps reporting presence while the page is on screen, even without interaction', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-10-15T03:21:00Z'));
    track('visitou');
    await vi.advanceTimersByTimeAsync(0);
    const first = activity();
    const count = vi.mocked(trackLead).mock.calls.length;
    await vi.advanceTimersByTimeAsync(30000);
    // A visitor who only reads must still count as being on the site.
    expect(vi.mocked(trackLead).mock.calls.length).toBeGreaterThan(count);
    // Presence reports never fake a newer interaction.
    expect(activity()).toBe(first);
    vi.useRealTimers();
  });
  it('stops reporting as soon as the page leaves the screen', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-10-15T03:24:00Z'));
    track('visitou');
    await vi.advanceTimersByTimeAsync(0);
    const count = vi.mocked(trackLead).mock.calls.length;
    const flag = Object.getOwnPropertyDescriptor(document, 'visibilityState');
    Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true });
    await vi.advanceTimersByTimeAsync(45000);
    expect(vi.mocked(trackLead).mock.calls.length).toBe(count);
    if (flag) Object.defineProperty(document, 'visibilityState', flag);
    vi.useRealTimers();
  });
  it('keeps the store working when a visitor report fails or is cancelled', async () => {
    const abort = Object.assign(new Error('This operation was aborted'), { name: 'AbortError' });
    vi.mocked(trackLead).mockRejectedValueOnce(abort);
    expect(() => track('checkout')).not.toThrow();
    await Promise.resolve();
    expect(vi.mocked(trackLead)).toHaveBeenCalled();
  });
});