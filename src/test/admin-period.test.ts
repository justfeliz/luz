import { describe, it, expect } from 'vitest';
import { brasiliaDate, brasiliaMidnight, periodStart, isInPeriod } from '@/lib/admin-period';
describe('Brasília daily reporting', () => {
  it('switches only at 03:00 UTC', () => {
    expect(brasiliaDate('2026-10-15T02:59:59Z')).toBe('2026-10-14');
    expect(brasiliaDate('2026-10-15T03:00:00Z')).toBe('2026-10-15');
    expect(brasiliaMidnight(Date.parse('2026-10-15T03:21:00Z'))).toBe(Date.parse('2026-10-15T03:00:00Z'));
  });
  it('excludes yesterday without deleting history', () => {
    const now = Date.parse('2026-10-15T03:21:00Z');
    expect(isInPeriod('2026-10-15T02:59:59Z', periodStart(now), now)).toBe(false);
    expect(isInPeriod('2026-10-15T03:01:00Z', periodStart(now), now)).toBe(true);
    expect(isInPeriod('2026-10-15T02:59:59Z', periodStart(now, 7), now)).toBe(true);
  });
});