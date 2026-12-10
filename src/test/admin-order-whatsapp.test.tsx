import { fireEvent, render, cleanup, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminOrderWhatsApp } from '@/components/admin-order-whatsapp';

const mocks = vi.hoisted(() => ({ prepare: vi.fn() }));
vi.mock('@/lib/receipts.functions', () => ({ prepareReminder: 'prepare' }));
vi.mock('@tanstack/react-start', () => ({ useServerFn: () => mocks.prepare }));

describe('manual pending-order WhatsApp action', () => {
  beforeEach(() => vi.clearAllMocks());
  afterEach(() => { cleanup(); vi.restoreAllMocks(); });
  const expected = 'https://api.whatsapp.com/send?phone=5511999999999&text=Pedido%20pendente%20com%20Pix%20e%20comprovante';
  it('opens the customer conversation with the prepared message only after a click', async () => {
    const tab = { opener: {} };
    const open = vi.spyOn(window, 'open').mockReturnValue(tab as unknown as Window);
    mocks.prepare.mockResolvedValue({ phone: '5511999999999', message: 'Pedido pendente com Pix e comprovante' });
    const { getByRole, findByRole } = render(<AdminOrderWhatsApp id="pending-id" status="pending"/>);
    expect(mocks.prepare).not.toHaveBeenCalled();
    expect(open).not.toHaveBeenCalled();
    fireEvent.click(getByRole('button'));
    await waitFor(() => expect(open).toHaveBeenCalledWith(expected, '_blank'));
    expect(mocks.prepare).toHaveBeenCalledExactlyOnceWith({ data: { id: 'pending-id' } });
    expect(tab.opener).toBeNull();
    expect((await findByRole('link')).getAttribute('href')).toBe(expected);
  });
  it('keeps a clickable conversation link when the browser blocks the new tab', async () => {
    vi.spyOn(window, 'open').mockReturnValue(null);
    mocks.prepare.mockResolvedValue({ phone: '5511999999999', message: 'Pedido pendente com Pix e comprovante' });
    const { getByRole, findByRole } = render(<AdminOrderWhatsApp id="pending-id" status="pending"/>);
    fireEvent.click(getByRole('button'));
    expect((await findByRole('link')).getAttribute('href')).toBe(expected);
  });
  it('does not offer or prepare WhatsApp for paid orders', () => {
    const { queryByRole } = render(<AdminOrderWhatsApp id="paid-id" status="approved"/>);
    expect(queryByRole('button')).toBeNull();
    expect(mocks.prepare).not.toHaveBeenCalled();
  });
  it('shows the error and opens nothing when the pending Pix cannot be used', async () => {
    const open = vi.spyOn(window, 'open');
    mocks.prepare.mockRejectedValue(new Error('Pix vencido'));
    const { getByRole, findByRole } = render(<AdminOrderWhatsApp id="expired-id" status="pending"/>);
    fireEvent.click(getByRole('button'));
    expect((await findByRole('alert')).textContent).toBe('Pix vencido');
    expect(open).not.toHaveBeenCalled();
  });
});