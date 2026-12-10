import { describe, it, expect } from 'vitest';
import { summarizeAttempts, type PixAttempt } from '@/lib/pix-attempts';
const a = (o: Partial<PixAttempt>): PixAttempt => ({ id: Math.random().toString(), created_at: '', order_id: null, gateway: 'flevopag', outcome: 'sucesso', is_retry: false, total_ms: 0, provider_ms: null, ...o, reason: null });
describe('summarizeAttempts', () => {
  it('counts failures, retries and averages gateway time of successes only', () => {
    const s = summarizeAttempts([a({ provider_ms: 2000 }), a({ provider_ms: 4000 }), a({ outcome: 'falha', provider_ms: 20000 }), a({ outcome: 'aguardando', is_retry: true })]);
    expect(s).toMatchObject({ total: 4, success: 2, failed: 1, retries: 1, avgMs: 3000, successRate: 50 });
  });
});
