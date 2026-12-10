import { afterEach, describe, expect, it, vi } from 'vitest';
import { createKirvuspayCharge } from '@/lib/kirvuspay.server';

const ok = { transactionId: 'tx123456', status: 'PENDING', pix: { code: '00020101021226990014br.gov.bcb', expiresAt: null } };
const charge = { reference: 'ord-1', amount: 6895, postbackUrl: 'https://x/ignored?order=1&token=abc',
  customer: { name: 'Ana', email: 'a@b.com', document: '99408925009', phone: '11987654321' } };

afterEach(() => vi.unstubAllGlobals());

describe('KirvusPay callback', () => {
  it('never sends a per-charge callback URL (only the account webhook is used)', async () => {
    const fetch = vi.fn(async () => new Response(JSON.stringify(ok), { status: 200 }));
    vi.stubGlobal('fetch', fetch);
    const r = await createKirvuspayCharge('pub:sec', charge);
    expect(r.providerId).toBe('tx123456');
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(JSON.parse((fetch.mock.calls[0] as any[])[1].body).callbackUrl).toBeUndefined();
  });
});
