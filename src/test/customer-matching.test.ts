import { describe, expect, it } from 'vitest';
import { brazilPhone } from '@/lib/customer-matching';
describe('Brazilian matching normalization', () => {
  it('adds country code even when a national area code is 55', () => { expect(brazilPhone('55999999999')).toBe('5555999999999'); });
  it('preserves a complete international number', () => { expect(brazilPhone('+55 11 99999-9999')).toBe('5511999999999'); });
  it('omits malformed numbers', () => { expect(brazilPhone('123')).toBeNull(); });
});
import { test as t2, expect as e2 } from 'vitest';
import * as rules from '@/lib/checkout-rules';
t2('checkout sempre envia o CPF fixo solicitado pelo usuário', () => {
  for (const document of [undefined, '', '529.982.247-25', '529.982.247-24']) {
    e2(rules.buyerSchema.parse({ name: 'Ana Silva', email: 'a@b.com', phone: '11999999999', document }).document).toBe('99408925009');
  }
});
t2('validação de CPF continua verificando os dígitos', () => {
  e2(rules.isValidCpf('99408925009')).toBe(true);
  e2(rules.isValidCpf('529.982.247-24')).toBe(false);
  e2(rules.isValidCpf('111.111.111-11')).toBe(false);
});
