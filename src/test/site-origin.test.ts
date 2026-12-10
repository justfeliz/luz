import { describe, it, expect } from 'vitest';
import { SITE_ORIGIN } from '@/lib/site-origin';

describe('site origin', () => {
  it('points payment notifications to the published store address', () => {
    expect(SITE_ORIGIN).toBe('https://luzevela.com');
  });
});
