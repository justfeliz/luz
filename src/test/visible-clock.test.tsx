import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useVisibleClock } from '@/hooks/use-visible-clock';

describe('visible clock', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(100250);
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible');
  });
  afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });

  it('aligns updates to the second and removes its timer on unmount', () => {
    const { result, unmount } = renderHook(() => useVisibleClock());
    act(() => vi.advanceTimersByTime(749));
    expect(result.current).toBe(100250);
    act(() => vi.advanceTimersByTime(1));
    expect(result.current).toBe(101000);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('stops while hidden and catches up immediately when visible', () => {
    const { result } = renderHook(() => useVisibleClock());
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
    act(() => document.dispatchEvent(new Event('visibilitychange')));
    expect(vi.getTimerCount()).toBe(0);
    act(() => vi.advanceTimersByTime(10000));
    expect(result.current).toBe(100250);
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible');
    act(() => document.dispatchEvent(new Event('visibilitychange')));
    expect(result.current).toBe(110250);
    expect(vi.getTimerCount()).toBe(1);
  });

  it('uses minute boundaries for views without live second counters', () => {
    const { result } = renderHook(() => useVisibleClock(60000));
    act(() => vi.advanceTimersByTime(19749));
    expect(result.current).toBe(100250);
    act(() => vi.advanceTimersByTime(1));
    expect(result.current).toBe(120000);
  });
});