import { afterEach, describe, expect, it, vi } from 'vitest';
import { FRUITFY_PRODUCT_ID, fruitfyVerifiedStatus, probeFruitfy } from '../lib/fruitfy.server';

afterEach(() => vi.unstubAllGlobals());

describe('FruitFy checkout configuration', () => {
  it('uses the registered product supplied for this store', () => {
    expect(FRUITFY_PRODUCT_ID).toBe('a35998e0-c001-4d59-a162-08813f337b89');
  });

  it('accepts approval only for the matching order and server total', () => {
    const response = { data: { uuid: 'order-1', total_gross_amount: 6834, status: 'paid' } };
    expect(fruitfyVerifiedStatus(response, 'order-1', 6834)).toBe('approved');
    expect(() => fruitfyVerifiedStatus(response, 'order-2', 6834)).toThrow('Transaction mismatch');
    expect(() => fruitfyVerifiedStatus(response, 'order-1', 1)).toThrow('Transaction mismatch');
  });

  it('does not treat a missing API route as accepted authentication', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{}', { status: 404 })));
    expect(await probeFruitfy('test:store')).toBe(false);
  });

  it('verifies authentication using an empty request that cannot create a charge', async () => {
    const send = vi.fn().mockResolvedValue(Response.json({ errors: { name: [], email: [], phone: [], cpf: [], items: [] } }, { status: 422 }));
    vi.stubGlobal('fetch', send);
    expect(await probeFruitfy('test:store')).toBe(true);
    expect(send).toHaveBeenCalledWith('https://api.fruitfy.io/api/pix/charge', expect.objectContaining({ body: '{}' }));
  });

  it('maps generated, pending and refused Pix to non-approved statuses', () => {
    const r = (status: string) => fruitfyVerifiedStatus({ data: { uuid: 'o', total_gross_amount: 6800, status } }, 'o', 6800);
    expect(r('waiting_payment')).toBe('pending');
    expect(r('pending')).toBe('pending');
    expect(r('refused')).toBe('failed');
    expect(r('canceled')).toBe('failed');
    expect(r('expired')).toBe('failed');
    expect(r('paid')).toBe('approved');
  });
});
