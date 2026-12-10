import { describe, expect, it, vi } from 'vitest';
import { readAdminHistory } from '../lib/admin-pagination';

describe('complete admin history', () => {
  it('reads beyond the old limits and tolerates a smaller backend response cap', async () => {
    const history = Array.from({ length: 5201 }, (_, id) => ({ id }));
    const fetchBatch = vi.fn(async (from: number, to: number) => ({
      data: history.slice(from, Math.min(to + 1, from + 250)), count: history.length, error: null,
    }));
    expect(await readAdminHistory(fetchBatch)).toEqual(history);
  });
  it('asks for the total only on the first page', async () => {
    const history = Array.from({ length: 2500 }, (_, id) => id);
    const fetchBatch = vi.fn(async (from: number, to: number, withCount: boolean) => ({
      data: history.slice(from, to + 1), count: withCount ? history.length : null, error: null,
    }));
    expect(await readAdminHistory(fetchBatch)).toHaveLength(2500);
    expect(fetchBatch.mock.calls.filter(c => c[2]).length).toBe(1);
  });
  it('returns an empty history only when the count is zero', async () => {
    expect(await readAdminHistory(async () => ({ data: [], count: 0, error: null }))).toEqual([]);
  });
  it('rejects incomplete reads and page errors rather than publishing partial totals', async () => {
    await expect(readAdminHistory(async () => ({ data: [], count: 501, error: null }))).rejects.toThrow('Consulta incompleta');
    await expect(readAdminHistory(async () => ({ data: [], count: null, error: null }))).rejects.toThrow('total');
    await expect(readAdminHistory(async () => ({ data: null, count: null, error: new Error('offline') }))).rejects.toThrow('offline');
  });
  it('fetches exactly full batches without needing a trailing empty page', async () => {
    const fetchBatch = vi.fn(async () => ({ data: Array.from({ length: 1000 }, (_, id) => id), count: 1000, error: null }));
    expect(await readAdminHistory(fetchBatch)).toHaveLength(1000);
    expect(fetchBatch).toHaveBeenCalledTimes(1);
  });
});
