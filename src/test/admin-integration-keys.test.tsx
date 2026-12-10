import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { AdminIntegrationKeys } from '@/components/admin-integration-keys';

const mocks = vi.hoisted(() => ({ list: vi.fn(), save: vi.fn() }));
vi.mock('@/lib/integration-settings.functions', () => ({ listIntegrationSettings: 'list', saveIntegrationSetting: 'save' }));
vi.mock('@tanstack/react-start', () => ({ useServerFn: (fn: string) => fn === 'list' ? mocks.list : mocks.save }));
beforeEach(() => vi.resetAllMocks());
afterEach(cleanup);

it('keeps saved configuration unknown on read failure and recovers with retry', async () => {
  mocks.list.mockRejectedValueOnce(new Error('unavailable')).mockResolvedValueOnce([{ key: 'TIKTOK_PIXEL_ID', panel: false, secret: true, updatedAt: null }]);
  render(<AdminIntegrationKeys />);
  await screen.findByRole('alert');
  expect(screen.queryByText('Não configurada')).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }));
  await waitFor(() => expect(mocks.list).toHaveBeenCalledTimes(2));
  await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument());
});

it('allows only one in-flight key change and clears the draft after saving', async () => {
  mocks.list.mockResolvedValue([{ key: 'TIKTOK_PIXEL_ID', panel: false, secret: true, updatedAt: null }]);
  let resolveSave: ((value: { ok: boolean }) => void) | undefined;
  mocks.save.mockImplementation(() => new Promise(resolve => { resolveSave = resolve; }));
  render(<AdminIntegrationKeys />);
  const firstInput = screen.getAllByPlaceholderText('Nova chave')[0];
  if (!firstInput) throw new Error('Missing credential input');
  await waitFor(() => expect(mocks.list).toHaveBeenCalledOnce());
  fireEvent.change(firstInput, { target: { value: 'test-pixel-value' } });
  const firstSave = screen.getAllByRole('button', { name: 'Salvar' })[0];
  if (!firstSave) throw new Error('Missing save control');
  await waitFor(() => expect(firstSave).toBeEnabled());
  fireEvent.click(firstSave);
  expect(mocks.save).toHaveBeenCalledExactlyOnceWith({ data: { key: 'TIKTOK_PIXEL_ID', value: 'test-pixel-value' } });
  expect(screen.getAllByRole('button', { name: 'Salvar' }).every(button => button.hasAttribute('disabled'))).toBe(true);
  if (!resolveSave) throw new Error('Save did not start');
  resolveSave({ ok: true });
  await waitFor(() => expect(firstInput).toHaveValue(''));
});