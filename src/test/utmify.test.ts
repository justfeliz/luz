import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { buildUtmifyOrder, utmifyStatus, type UtmifyOrder } from '@/lib/utmify-order';
import { captureUtmifyTracking, normalizeUtmifyTracking } from '@/lib/utmify-tracking';
import { FIXED_CHECKOUT_CPF } from '@/lib/checkout-rules';
import { sendUtmifyPayload, reportUtmifyOrder } from '@/lib/utmify.server';

const mocks = vi.hoisted(() => ({ rpc: vi.fn(), from: vi.fn() }));
vi.mock('@/integrations/supabase/client.server', () => ({ supabaseAdmin: mocks }));
const order: UtmifyOrder = { id: 'test-order', status: 'pending', amount: 17468, quantity: 2, option_name: 'Preto/Inox · 220V',
  customer: { name: 'Cliente Teste', email: 'teste@example.com', phone: '11999999999', document: FIXED_CHECKOUT_CPF },
  addons: [{ id: 'mixer-m14' }], extra_helmets: [], tracking_parameters: { utm_source: 'TikTok', utm_medium: 'grupo|123', utm_term: 'feed' },
  created_at: '2026-11-30T00:01:00-03:00', paid_at: null };
beforeEach(() => { vi.clearAllMocks(); sessionStorage.clear(); window.history.replaceState({}, '', '/'); vi.stubEnv('UTMIFY_API_TOKEN', 'test-credential'); });
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

describe('UTMify authoritative orders', () => {
  it('never reports an unpaid Pix as a sale', () => { const p = buildUtmifyOrder(order); expect(p.status).toBe('waiting_payment'); expect(p.approvedDate).toBeNull(); expect(utmifyStatus('approved', null)).toBeNull(); });
  it('uses the same order ID and original UTC creation time on approval', () => { const pending = buildUtmifyOrder(order); const paid = buildUtmifyOrder({ ...order, status: 'approved', paid_at: '2026-11-30T03:10:00Z' }); expect(paid.orderId).toBe(pending.orderId); expect(paid.createdAt).toBe('2026-11-30 03:01:00'); expect(paid.status).toBe('paid'); expect(paid.approvedDate).toBe('2026-11-30 03:10:00'); });
  it('sends server cents and extras only once, regardless of primary quantity', () => { const p = buildUtmifyOrder(order); expect(p.commission.totalPriceInCents).toBe(17468); expect(p.products.map(i => [i.quantity, i.priceInCents])).toEqual([[2, 6834], [1, 3800]]); });
  it('reports the PE60 product rather than a legacy helmet', () => { const p = buildUtmifyOrder({ ...order, option_name: 'produto:panela-pressao-pe60', amount: 7200, quantity: 1, addons: [] }); expect(p.products[0]?.id).toBe('panela-pressao-pe60'); expect(p.products[0]?.priceInCents).toBe(7200); });
  it('keeps campaign group and placement separate', () => { expect(buildUtmifyOrder(order).trackingParameters).toMatchObject({ utm_medium: 'grupo|123', utm_term: 'feed', utm_source: 'TikTok' }); });
  it('does not identify customers using the fixed gateway CPF', () => { expect(buildUtmifyOrder(order).customer.document).toBeNull(); });
  it('does not invent a gateway fee or count revenue in reais as cents', () => { expect(buildUtmifyOrder(order).commission).toEqual({ totalPriceInCents: 17468, gatewayFeeInCents: 0, userCommissionInCents: 17468, currency: 'BRL' }); });
  it('subtracts the configured gateway fee from the net commission', () => { expect(buildUtmifyOrder(order, false, 1000).commission).toEqual({ totalPriceInCents: 17468, gatewayFeeInCents: 1000, userCommissionInCents: 16468, currency: 'BRL' }); expect(buildUtmifyOrder(order, false, 999999).commission.userCommissionInCents).toBe(0); });
  it('prices the chosen tree height and names the variation', () => { const p = buildUtmifyOrder({ ...order, option_name: 'produto:arvore-natal-kit · 150cm · Verde · 110V', amount: 7213, quantity: 1, addons: [] }); expect(p.products[0]).toMatchObject({ id: 'arvore-natal-kit', priceInCents: 7213, name: expect.stringContaining('150cm') }); expect(p.commission.totalPriceInCents).toBe(7213); });
  it('reports confirmed refund time', () => { const p = buildUtmifyOrder({ ...order, status: 'refunded', paid_at: '2026-11-30T03:10:00Z', utmify_refunded_at: '2026-11-30T03:12:00Z' }); expect(p.status).toBe('refunded'); expect(p.refundedAt).toBe('2026-11-30 03:12:00'); });
  it('test validation cannot register a real sale', () => { expect(buildUtmifyOrder(order, true).isTest).toBe(true); expect(buildUtmifyOrder(order).isTest).toBe(false); });
});
describe('UTMify URL capture', () => {
  it('preserves all seven parameters across checkout navigation', () => { window.history.replaceState({}, '', '/?src=video&sck=click&utm_source=tiktok&utm_campaign=camp%7C1&utm_medium=group%7C2&utm_content=ad%7C3&utm_term=feed'); const captured = captureUtmifyTracking(); window.history.replaceState({}, '', '/checkout'); expect(captureUtmifyTracking()).toEqual(captured); expect(Object.values(captured)).toEqual(['video','click','tiktok','camp|1','group|2','ad|3','feed']); });
  it('does not combine two different campaigns', () => { window.history.replaceState({}, '', '/?utm_campaign=old&utm_content=old-ad'); captureUtmifyTracking(); window.history.replaceState({}, '', '/?utm_campaign=new'); expect(captureUtmifyTracking()).toMatchObject({ utm_campaign: 'new', utm_content: null }); });
  it('unknown traffic stays null instead of invented campaign attribution', () => { expect(normalizeUtmifyTracking({}).utm_campaign).toBeNull(); });
});
describe('UTMify delivery safety', () => {
  it('records API acceptance without retaining raw response fields', async () => { vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ ok: true, customer: 'private' }))); expect(await sendUtmifyPayload(buildUtmifyOrder(order, true))).toEqual({ accepted: true, http: 200, reason: 'accepted' }); });
  it('does not mark a provider rejection accepted', async () => { vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ ok: false }))); expect((await sendUtmifyPayload(buildUtmifyOrder(order))).accepted).toBe(false); });
  it('network failure returns a retryable safe result', async () => { vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('private provider body'))); expect(await sendUtmifyPayload(buildUtmifyOrder(order))).toEqual({ accepted: false, http: null, reason: 'network_or_timeout' }); });
  it('no claim means no concurrent duplicate send', async () => { mocks.rpc.mockResolvedValue({ data: [], error: null }); const fetch = vi.fn(); vi.stubGlobal('fetch', fetch); await reportUtmifyOrder(order.id); expect(fetch).not.toHaveBeenCalled(); });
  it('privacy refusal never sends customer or advertising data', async () => { mocks.rpc.mockResolvedValueOnce({ data: [{ ...order, lead_id: 'lead', advertising_blocked: true }], error: null }).mockResolvedValueOnce({ error: null }); const chain = { select: vi.fn().mockReturnThis(), eq: vi.fn().mockReturnThis(), maybeSingle: vi.fn().mockResolvedValue({ data: { country: 'BR', advertising_blocked: false } }) }; mocks.from.mockReturnValue(chain); const fetch = vi.fn(); vi.stubGlobal('fetch', fetch); await reportUtmifyOrder(order.id); expect(fetch).not.toHaveBeenCalled(); expect(mocks.rpc).toHaveBeenLastCalledWith('complete_utmify_order', expect.objectContaining({ p_complete: true, p_result: expect.objectContaining({ reason: 'privacy_blocked' }) })); });
  it('delivery rejection leaves the order queued for retry', async () => { mocks.rpc.mockResolvedValueOnce({ data: [{ ...order, lead_id: 'lead', advertising_blocked: false, utmify_sent_status: null }], error: null }).mockResolvedValueOnce({ error: null }); const chain = { select: vi.fn().mockReturnThis(), eq: vi.fn().mockReturnThis(), maybeSingle: vi.fn().mockResolvedValue({ data: { country: 'BR', advertising_blocked: false } }) }; mocks.from.mockReturnValue(chain); vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{}', { status: 500 }))); await reportUtmifyOrder(order.id); expect(mocks.rpc).toHaveBeenLastCalledWith('complete_utmify_order', expect.objectContaining({ p_complete: false, p_sent_status: '' })); });
});