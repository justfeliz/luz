import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminGatewayPixTest } from '@/components/admin-gateway-pix-test';

const mocks = vi.hoisted(() => ({ generate: vi.fn() }));
vi.mock('@/lib/admin-gateway-test.functions', () => ({ generateGatewayTestPix: 'generate', GATEWAY_TEST_AMOUNT_CENTS: 500 }));
vi.mock('@tanstack/react-start', () => ({ useServerFn: () => mocks.generate }));

const gateways = [
  { id: 'fruitfy', name: 'Fruitfy', configured: true },
  { id: 'sagacepay', name: 'SagacePay', configured: true },
  { id: 'freepay', name: 'FreePay Brasil', configured: false },
];

describe('tela de teste de Pix do gateway', () => {
  beforeEach(() => vi.clearAllMocks());
  afterEach(cleanup);

  it('escolhe o gateway sem alterar o ativo e mostra valor, tempo, código e QR', async () => {
    mocks.generate.mockResolvedValue({
      ok: true, gateway: 'sagacepay', gatewayName: 'SagacePay', elapsedMs: 1230,
      amount: 500, reference: 'reference-1', providerId: 'provider-1', code: '00020101021226580014br.gov.bcb.pix',
      expiresAt: '2026-11-26T06:00:00.000Z', message: 'Pix gerado em 1,23 s.',
    });
    render(<AdminGatewayPixTest gateways={gateways} active="fruitfy" />);
    const select = screen.getByLabelText('Gateway para gerar Pix de teste') as HTMLSelectElement;
    expect(select.value).toBe('fruitfy');
    expect(screen.getByText(/R\$ 5,00/)).toBeInTheDocument();
    expect((screen.getByRole('option', { name: 'FreePay Brasil · chave não cadastrada' }) as HTMLOptionElement).disabled).toBe(true);
    fireEvent.change(select, { target: { value: 'sagacepay' } });
    fireEvent.click(screen.getByRole('button', { name: 'Gerar Pix de teste' }));
    expect(mocks.generate).toHaveBeenCalledExactlyOnceWith({ data: { gateway: 'sagacepay' } });
    expect(await screen.findByDisplayValue('00020101021226580014br.gov.bcb.pix')).toBeInTheDocument();
    expect(screen.getByText('SagacePay: Pix gerado em 1,23 s.')).toBeInTheDocument();
    expect(await screen.findByAltText('QR Code do Pix de teste')).toBeInTheDocument();
    expect(screen.getByText('Transação: provider-1')).toBeInTheDocument();
  });
});
