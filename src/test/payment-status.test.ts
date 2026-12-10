import { beforeEach, describe, expect, it, vi } from 'vitest';
import { persistProviderStatus } from '@/lib/payment-status.server';
const mocks = vi.hoisted(() => ({ from: vi.fn(), save: vi.fn(), eq: vi.fn() }));
vi.mock('@/integrations/supabase/client.server', () => ({ supabaseAdmin: { from: mocks.from } }));
describe('Authoritative payment transitions', () => {
  const order = { id: 'order-1', provider_id: 'provider-1', amount: 8123, status: 'approved' };
  beforeEach(() => { vi.clearAllMocks(); const chain: any = { eq: mocks.eq, select: () => chain, maybeSingle: mocks.save }; mocks.eq.mockReturnValue(chain); mocks.from.mockReturnValue({ update: () => chain }); });
  it('does not undo approval with delayed pending', async () => { expect(await persistProviderStatus(order, { id: 'provider-1', amount: '81.23', status: 'pending' })).toBe('approved'); expect(mocks.from).not.toHaveBeenCalled(); });
  it('does not undo approval with expired', async () => { expect(await persistProviderStatus(order, { id: 'provider-1', amount: '81.23', status: 'expired' })).toBe('approved'); expect(mocks.from).not.toHaveBeenCalled(); });
  it('records authoritative refund with concurrency guards', async () => { mocks.save.mockResolvedValue({ data: { status: 'refunded' }, error: null }); expect(await persistProviderStatus(order, { id: 'provider-1', amount: '81.23', status: 'refunded' })).toBe('refunded'); expect(mocks.eq).toHaveBeenCalledWith('status', 'approved'); expect(mocks.eq).toHaveBeenCalledWith('provider_id', 'provider-1'); });
});