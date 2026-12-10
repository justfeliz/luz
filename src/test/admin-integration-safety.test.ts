import { expect, it, vi } from 'vitest';
vi.mock('@/integrations/supabase/auth-middleware', () => ({ requireSupabaseAuth: {} }));
vi.mock('@tanstack/react-start', () => ({ createServerFn: () => { const chain: any = { middleware: () => chain, inputValidator: () => chain, handler: (fn: unknown) => fn }; return chain; } }));
import { sendTikTokProbeEvents } from '@/lib/admin.functions';
it('never emits fabricated live purchases from the legacy probe endpoint', async () => {
  const fetchMock = vi.fn(); vi.stubGlobal('fetch', fetchMock);
  const handler = sendTikTokProbeEvents as unknown as (input: unknown) => Promise<unknown>;
  await handler({ context: { userId: 'admin-test', supabase: { rpc: vi.fn().mockResolvedValue({ data: true }) } } });
  expect(fetchMock).not.toHaveBeenCalled();
});