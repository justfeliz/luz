export type PixAttempt = { id: string; created_at: string; order_id: string | null; gateway: string; outcome: string; is_retry: boolean; total_ms: number; provider_ms: number | null; reason: string | null };

/** Summary stats over Pix generation attempts (pure, testable). */
export function summarizeAttempts(rows: PixAttempt[]) {
  const total = rows.length;
  const ok = rows.filter(r => r.outcome === 'sucesso');
  const failed = rows.filter(r => r.outcome === 'falha' || r.outcome === 'erro').length;
  const retries = rows.filter(r => r.is_retry || r.outcome === 'aguardando').length;
  const times = ok.map(r => r.provider_ms ?? r.total_ms).sort((a, b) => a - b);
  const avg = times.length ? Math.round(times.reduce((a, b) => a + b, 0) / times.length) : 0;
  const p90 = times.length ? times[Math.min(times.length - 1, Math.floor(times.length * 0.9))]! : 0;
  return { total, success: ok.length, failed, retries, avgMs: avg, p90Ms: p90, successRate: total ? Math.round((ok.length / total) * 100) : 0 };
}
