import { describe, expect, it } from 'vitest';
import { readThankYouSession } from '@/lib/thank-you-session';

const id = '3f2a1b9c-7d4e-4c8a-9b6f-1e5d2c8a4b70';
const otherId = '9f8e7d6c-5b4a-4321-8765-4321fedcba09';
const token = 'a'.repeat(64);
const customer = { name: 'Cliente de Teste', email: 'teste@example.com', document: '52998224725', phone: '11999999999' };
const address = { street: 'Praça da Sé', number: '10', complement: '', neighborhood: 'Sé', city: 'São Paulo', state: 'SP', zipcode: '01001000' };
const order = { id, status: 'approved', code: 'test-pix-code', image: null, expiresAt: null, amount: 6834 };
const valid = JSON.stringify({ access: { id, token }, order, option: 'Capacete', quantity: 2, shipping: 'padrao', addons: [], extraHelmets: [], customer, address });

describe('Thank-you page session', () => {
  it('reads a complete session with the ordered values', () => {
    const session = readThankYouSession(valid);
    expect(session?.order.amount).toBe(6834);
    expect(session?.order.status).toBe('approved');
    expect(session?.option).toBe('Capacete');
    expect(session?.quantity).toBe(2);
    expect(session?.shipping).toBe('padrao');
    expect(session?.details.customer.name).toBe('Cliente de Teste');
    expect(session?.details.address.zipcode).toBe('01001000');
  });

  it('rejects missing, unreadable and tampered sessions', () => {
    expect(readThankYouSession(null)).toBeNull();
    expect(readThankYouSession('não é json')).toBeNull();
    expect(readThankYouSession(JSON.stringify({ ...JSON.parse(valid), access: { id, token: 'zz' } }))).toBeNull();
    expect(readThankYouSession(JSON.stringify({ ...JSON.parse(valid), order: { ...order, id: otherId } }))).toBeNull();
    expect(readThankYouSession(JSON.stringify({ ...JSON.parse(valid), option: 'Branco - 12V' }))).toBeNull();
    expect(readThankYouSession(JSON.stringify({ ...JSON.parse(valid), customer: { ...customer, phone: '123' } }))).toBeNull();
  });
});
