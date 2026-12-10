import { describe, expect, it } from 'vitest';
import { adminPage } from '@/lib/admin-page';

describe('admin pagination after live changes', () => {
  it('returns to the last available page when records disappear', () => {
    expect(adminPage(3, 21, 20)).toEqual({ pages: 2, current: 1, start: 20, end: 40 });
  });
  it('keeps empty results on page one', () => {
    expect(adminPage(2, 0, 20)).toEqual({ pages: 1, current: 0, start: 0, end: 20 });
  });
  it('retains access to attempts beyond the former 300-record cap', () => {
    expect(adminPage(15, 321, 20)).toEqual({ pages: 17, current: 15, start: 300, end: 320 });
  });
});