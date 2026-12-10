import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CheckoutAddress, emptyDetails } from '@/components/checkout-address';

vi.mock('@/lib/lead-tracker', () => ({ setLeadDraft: vi.fn() }));
const validDetails = {
  ...emptyDetails,
  customer: { name: 'Cliente Teste', email: 'teste@example.com', phone: '(11) 99999-9999', document: '529.982.247-25' },
  address: { street: 'Praça da Sé', number: '10', complement: '', neighborhood: 'Sé', city: 'São Paulo', state: 'sp', zipcode: '01001-000' },
};
describe('Address submission for Pix', () => {
  beforeEach(() => { sessionStorage.clear(); HTMLElement.prototype.scrollIntoView = vi.fn(); });
  it('keeps incomplete contact and address when returning and reopening without generating Pix', () => {
    const save = vi.fn();
    const close = vi.fn();
    const first = render(<CheckoutAddress initial={null} onSave={save} onClose={close} />);
    fireEvent.change(screen.getByLabelText('Nome completo'), { target: { value: 'Ana Teste' } });
    fireEvent.change(screen.getByLabelText('E-mail'), { target: { value: 'ana@example.com' } });
    fireEvent.change(screen.getByLabelText('Telefone com DDD'), { target: { value: '11987654321' } });
    fireEvent.change(screen.getByLabelText('Endereço (Rua, Avenida, etc.)'), { target: { value: 'Rua Teste' } });
    fireEvent.click(screen.getByRole('switch'));
    fireEvent.click(screen.getByRole('button', { name: 'Voltar ao resumo' }));
    expect(close.mock.calls[0]?.[0]).toMatchObject({ customer: { name: 'Ana Teste' }, address: { street: 'Rua Teste' }, defaultAddress: false });
    expect(save).not.toHaveBeenCalled();
    first.unmount();
    render(<CheckoutAddress initial={null} onSave={save} onClose={close} />);
    expect(screen.getByLabelText('Nome completo')).toHaveValue('Ana Teste');
    expect(screen.getByLabelText('E-mail')).toHaveValue('ana@example.com');
    expect(screen.getByLabelText('Telefone com DDD')).toHaveValue('11987654321');
    expect(screen.getByLabelText('Endereço (Rua, Avenida, etc.)')).toHaveValue('Rua Teste');
    expect(screen.getByRole('switch')).not.toBeChecked();
    fireEvent.submit(screen.getByRole('button', { name: 'Salvar e gerar Pix' }).closest('form') as HTMLFormElement);
    expect(save).not.toHaveBeenCalled();
  });
  it('keeps an explicitly cleared draft empty after reopening', () => {
    const first = render(<CheckoutAddress initial={validDetails} onSave={vi.fn()} onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Limpar endereço' }));
    first.unmount();
    render(<CheckoutAddress initial={validDetails} onSave={vi.fn()} onClose={vi.fn()} />);
    expect(screen.getByLabelText('Nome completo')).toHaveValue('');
    expect(screen.getByLabelText('Endereço (Rua, Avenida, etc.)')).toHaveValue('');
  });
  it('submits validated contact and shipping directly to the Pix callback', () => {
    const save = vi.fn();
    render(<CheckoutAddress initial={validDetails} onSave={save} onClose={() => {}} />);
    fireEvent.submit(screen.getByRole('button', { name: 'Salvar e gerar Pix' }).closest('form') as HTMLFormElement);
    expect(save).toHaveBeenCalledTimes(1);
    expect(save).toHaveBeenCalledWith({ ...validDetails, customer: { ...validDetails.customer, phone: '11999999999', document: '99408925009' }, address: { ...validDetails.address, state: 'SP', zipcode: '01001000' } });
  });
  it.each(['', '529.982.247-24'])('uses the fixed CPF even if stored customer document is %s', document => {
    const save = vi.fn();
    render(<CheckoutAddress initial={{ ...validDetails, customer: { ...validDetails.customer, document } }} onSave={save} onClose={() => {}} />);
    fireEvent.submit(screen.getByRole('button', { name: 'Salvar e gerar Pix' }).closest('form') as HTMLFormElement);
    expect(save).toHaveBeenCalledTimes(1);
    expect(save.mock.calls[0]?.[0].customer.document).toBe('99408925009');
  });
  it('does not start Pix with incomplete shipping and focuses the missing field', () => {
    const save = vi.fn();
    render(<CheckoutAddress initial={{ ...validDetails, address: { ...validDetails.address, number: '' } }} onSave={save} onClose={() => {}} />);
    fireEvent.submit(screen.getByRole('button', { name: 'Salvar e gerar Pix' }).closest('form') as HTMLFormElement);
    expect(save).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Nº da residência (ou s/n)')).toHaveFocus();
  });
});