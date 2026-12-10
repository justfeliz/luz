import { describe, it, expect } from 'vitest';
import { normalizeEmail, normalizePhone, hashedMatch, sha256 } from '@/lib/tiktok-hash';
describe('tiktok hashing', () => {
  it('normalizes email', () => { expect(normalizeEmail('  Peres@Gmail.COM ')).toBe('peres@gmail.com'); expect(normalizeEmail('x')).toBe(''); });
  it('normalizes BR phone to E.164', () => { expect(normalizePhone('(51) 99490-2908')).toBe('+5551994902908'); expect(normalizePhone('5551994902908')).toBe('+5551994902908'); expect(normalizePhone('123')).toBe(''); });
  it('hashes with sha256 hex', async () => { expect(await sha256('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
    const m = await hashedMatch({ email: 'A@b.co', phone: '51994902908', externalId: 'o1' }); expect(m['email']).toBe(await sha256('a@b.co')); expect(m['phone']).toBe(await sha256('+5551994902908')); expect(m['external_id']).toBe(await sha256('o1')); });
});
