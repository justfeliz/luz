// Never treat a truncated response as a complete admin history.
// Only the first page asks for the exact total (counting is expensive); the rest are fetched in parallel.
export const ADMIN_BATCH_SIZE = 1000;
const PARALLEL = 6;

type Batch<T> = { data: T[] | null; count?: number | null; error: unknown };

export async function readAdminHistory<T>(
  fetchBatch: (from: number, to: number, withCount: boolean) => PromiseLike<Batch<T>>,
): Promise<T[]> {
  const first = await fetchBatch(0, ADMIN_BATCH_SIZE - 1, true);
  if (first.error) throw first.error;
  if (first.count === null || first.count === undefined) throw new Error('Não foi possível confirmar o total de registros.');
  const total = first.count;
  const rows: T[] = [...(first.data ?? [])];
  if (rows.length >= total) return rows;
  if (rows.length === 0) throw new Error('Consulta incompleta. Atualize para tentar novamente.');
  const stride = rows.length; // tolerate a backend page cap smaller than the requested batch
  const offsets: number[] = [];
  for (let o = stride; o < total; o += stride) offsets.push(o);
  for (let i = 0; i < offsets.length; i += PARALLEL) {
    const group = offsets.slice(i, i + PARALLEL);
    const results = await Promise.all(group.map(o => fetchBatch(o, o + stride - 1, false)));
    for (const r of results) {
      if (r.error) throw r.error;
      rows.push(...(r.data ?? []));
    }
  }
  if (rows.length < total) throw new Error('Consulta incompleta. Atualize para tentar novamente.');
  return rows;
}
