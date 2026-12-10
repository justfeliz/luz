import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Route } from '@/routes/admin.login';

const mocks = vi.hoisted(() => ({ setup: vi.fn(), create: vi.fn(), signIn: vi.fn(), rpc: vi.fn(), signOut: vi.fn(), navigate: vi.fn(), invalidate: vi.fn() }));
vi.mock('@tanstack/react-router', () => ({
  createFileRoute: () => (options: unknown) => ({ options }),
  useNavigate: () => mocks.navigate,
  useRouter: () => ({ invalidate: mocks.invalidate }),
}));
vi.mock('@/lib/admin-bootstrap.functions', () => ({ getAdminSetupState: 'setup', setupFirstAdmin: 'create' }));
vi.mock('@tanstack/react-start', () => ({ useServerFn: (name: string) => name === 'setup' ? mocks.setup : mocks.create }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { auth: { signInWithPassword: mocks.signIn, signOut: mocks.signOut }, rpc: mocks.rpc } }));

function showLogin() {
  const Component = Route.options.component as React.ComponentType;
  render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><Component /></QueryClientProvider>);
}

describe('Admin login', () => {
  beforeEach(() => { vi.resetAllMocks(); mocks.signIn.mockResolvedValue({ data: { user: { id: 'user-1' } }, error: null }); mocks.rpc.mockResolvedValue({ data: true, error: null }); });
  afterEach(cleanup);

  it('opens account creation when no administrator exists and enters after creation', async () => {
    mocks.setup.mockResolvedValue({ setupOpen: true });
    mocks.create.mockResolvedValue({ ok: true });
    showLogin();
    await screen.findByRole('button', { name: 'Criar conta e entrar' });
    fireEvent.change(screen.getByPlaceholderText('Seu e-mail'), { target: { value: 'admin@example.org' } });
    fireEvent.change(document.querySelector<HTMLInputElement>('input[autocomplete="new-password"]') as HTMLInputElement, { target: { value: 'test-password-2026' } });
    fireEvent.change(screen.getByPlaceholderText('Repita a senha'), { target: { value: 'test-password-2026' } });
    fireEvent.click(screen.getByRole('button', { name: 'Criar conta e entrar' }));
    await waitFor(() => expect(mocks.navigate).toHaveBeenCalledWith({ to: '/admin', replace: true }));
    expect(mocks.invalidate).toHaveBeenCalledOnce();
    expect(mocks.create).toHaveBeenCalledOnce();
  });

  it('keeps an invalid password on the login page with a Portuguese error', async () => {
    mocks.setup.mockResolvedValue({ setupOpen: false });
    mocks.signIn.mockResolvedValue({ error: new Error('Invalid login credentials') });
    showLogin();
    await waitFor(() => expect(screen.getByRole('button', { name: 'Entrar' })).toBeEnabled());
    fireEvent.change(screen.getByPlaceholderText('E-mail'), { target: { value: 'admin@example.org' } });
    fireEvent.change(screen.getByPlaceholderText('Senha (mín. 8)'), { target: { value: 'wrong-password' } });
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('E-mail ou senha incorretos');
    expect(mocks.navigate).not.toHaveBeenCalled();
  });

  it('does not silently navigate when the role check fails', async () => {
    mocks.setup.mockResolvedValue({ setupOpen: false });
    mocks.rpc.mockResolvedValue({ data: null, error: new Error('unavailable') });
    showLogin();
    await waitFor(() => expect(screen.getByRole('button', { name: 'Entrar' })).toBeEnabled());
    fireEvent.change(screen.getByPlaceholderText('E-mail'), { target: { value: 'admin@example.org' } });
    fireEvent.change(screen.getByPlaceholderText('Senha (mín. 8)'), { target: { value: 'test-password-2026' } });
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível verificar seu acesso');
    expect(mocks.navigate).not.toHaveBeenCalled();
  });
});