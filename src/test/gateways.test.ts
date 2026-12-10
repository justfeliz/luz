import { describe, expect, it } from 'vitest';
import { flevoVerifiedStatus, asGateway } from '@/lib/gateways.server';

describe('FlevoPag status verification', () => {
  it('accepts approval only for our reference and exact amount in cents', () => {
    expect(flevoVerifiedStatus({ external_id: 'ord-1', amount: 8123, status: 'approved' }, 'ord-1', 8123)).toBe('approved');
    expect(() => flevoVerifiedStatus({ external_id: 'other', amount: 8123, status: 'approved' }, 'ord-1', 8123)).toThrow();
    expect(() => flevoVerifiedStatus({ external_id: 'ord-1', amount: 1, status: 'approved' }, 'ord-1', 8123)).toThrow();
  });
  it('keeps pending as pending and rejects unknown statuses', () => {
    expect(flevoVerifiedStatus({ external_id: 'ord-1', amount: 8123, status: 'pending' }, 'ord-1', 8123)).toBe('pending');
    expect(() => flevoVerifiedStatus({ external_id: 'ord-1', amount: 8123, status: 'paid' }, 'ord-1', 8123)).toThrow();
  });
  it('orders without a recorded gateway stay on PixNerva', () => {
    expect(asGateway(null)).toBe('pixnerva');
    expect(asGateway('flevopag')).toBe('flevopag');
  });
});
