import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PixPayment } from '@/components/pix-payment';
import { emptyDetails } from '@/components/checkout-address';
import { ttEvent } from '@/lib/tiktok-pixel';

const mocks = vi.hoisted(() => ({ create: vi.fn(), check: vi.fn(), report: vi.fn().mockResolvedValue({ok:true}), navigate: vi.fn() }));
vi.mock('@/lib/pixnerva.functions', () => ({ createPix: 'create', checkPix: 'check', reportGeneratedPix: 'report' }));
vi.mock('@/lib/lead-tracker', () => ({ track: vi.fn(), setLeadPage: vi.fn(), setLeadDraft: vi.fn() }));
vi.mock('@/lib/tiktok-pixel', () => ({ ttEvent: vi.fn(), ttIdentify: vi.fn() }));
vi.mock('@/integrations/supabase/auth-middleware', () => ({ requireSupabaseAuth: {} }));
vi.mock('@tanstack/react-start', () => ({ useServerFn: (name: string) => name === 'create' ? mocks.create : name === 'report' ? mocks.report : mocks.check, createServerFn: () => { const b: any = { inputValidator: () => b, middleware: () => b, handler: (fn: any) => fn }; return b; }, createMiddleware: () => ({}) }));
vi.mock('@tanstack/react-router', () => ({ Link: ({ children }: { children: React.ReactNode }) => <span>{children}</span>, useNavigate: () => mocks.navigate }));

describe('Pix checkout screens', () => {
  beforeEach(() => { sessionStorage.clear(); vi.clearAllMocks(); });
  it('shows the generated code, opens order details and reads confirmation from the provider', async () => {
    mocks.create.mockResolvedValue({ order: { id: 'reference-order', status: 'pending', code: 'test-pix-code', image: null, amount: 8123, expiresAt: null } });
    mocks.check.mockResolvedValue({ status: 'approved' });
    render(<PixPayment option="Preto/Inox · 110V" quantity={1} shipping="padrao" details={{ ...emptyDetails, customer: { name: 'Cliente de Teste', email: 'teste@example.com', document: '52998224725', phone: '11999999999' }, address: { street: 'Praça da Sé', number: '10', complement: '', neighborhood: 'Sé', city: 'São Paulo', state: 'SP', zipcode: '01001000' } }} onClose={() => {}} />);
    expect(await screen.findByDisplayValue('test-pix-code')).toBeInTheDocument();
    expect(mocks.create).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('heading', { name: 'Resumo do seu pedido' })).toBeInTheDocument();
    expect(screen.getByText('Praça da Sé, 10')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: /Obrigado pela compra/ })).not.toBeInTheDocument();
    expect(ttEvent).not.toHaveBeenCalledWith('Purchase', expect.anything());
    fireEvent.click(screen.getByRole('button', { name: 'Ver pedido' }));
    expect(screen.getByText('Detalhes do pedido')).toBeInTheDocument();
    expect(screen.getByText('reference-order')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Verificar pagamento' }));
    await waitFor(() => expect(screen.getByText('Pagamento confirmado')).toBeInTheDocument());
    expect(mocks.check).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('heading', { name: 'Obrigado pela compra, Cliente!' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Visualizar código' })).not.toBeInTheDocument();
    expect(screen.getByText('Praça da Sé, 10')).toBeInTheDocument();
    await waitFor(() => expect(ttEvent).toHaveBeenCalledWith('Purchase', {value:81.23,quantity:1,productOption:'Preto/Inox · 110V',eventId:'paid-reference-order'}));
    expect(vi.mocked(ttEvent).mock.calls.filter(([event]) => event === 'Purchase')).toHaveLength(1);
    await waitFor(() => expect(mocks.navigate).toHaveBeenCalledWith({ to: '/obrigado', replace: true }), { timeout: 4000 });
    const handed = JSON.parse(sessionStorage.getItem('maxforca-pix') ?? '{}');
    expect(handed.order.status).toBe('approved');
    expect(handed.order.id).toBe('reference-order');
  });
});
