import { useQuery } from '@tanstack/react-query';
import { RefreshCw } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { summarizeAttempts, type PixAttempt } from '@/lib/pix-attempts';
import { readAdminHistory } from '@/lib/admin-pagination';
import { adminPage } from '@/lib/admin-page';
import { useState } from 'react';

const OUTCOME: Record<string, { label: string; cls: string }> = {
  sucesso: { label: 'Gerado', cls: 'text-primary' },
  aguardando: { label: 'Nova tentativa', cls: 'text-amber-400' },
  falha: { label: 'Falha · novo pedido', cls: 'text-destructive' },
  erro: { label: 'Erro', cls: 'text-destructive' },
};
const secs = (ms: number | null) => (ms == null ? '—' : `${(ms / 1000).toFixed(1)} s`);

export function AdminPixAttempts() {
  const [page, setPage] = useState(0);
  const { data = [], isLoading, error, refetch, isFetching } = useQuery({
    queryKey: ['pix-attempts'],
    queryFn: () => readAdminHistory((from, to, withCount) => supabase.from('pix_attempts')
      .select('*', withCount ? { count: 'exact' } : undefined)
      .order('created_at', { ascending: false }).order('id', { ascending: false }).range(from, to)) as Promise<PixAttempt[]>,
    refetchInterval: 15000,
  });
  const s = summarizeAttempts(data);
  const paging = adminPage(page, data.length, 20);
  return <div className="space-y-4">
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      <Card className="p-3"><p className="text-xs text-muted-foreground">Tentativas</p><p className="text-xl font-bold">{s.total}</p></Card>
      <Card className="p-3"><p className="text-xs text-muted-foreground">Sucesso</p><p className="text-xl font-bold">{s.successRate}%</p></Card>
      <Card className="p-3"><p className="text-xs text-muted-foreground">Falhas · novas tentativas</p><p className="text-xl font-bold">{s.failed} · {s.retries}</p></Card>
      <Card className="p-3"><p className="text-xs text-muted-foreground">Tempo do gateway (média · 90%)</p><p className="text-xl font-bold">{secs(s.avgMs)} · {secs(s.p90Ms)}</p></Card>
    </div>
    <Card className="p-0">
      <div className="flex items-center justify-between border-b p-3"><h3 className="font-semibold">Histórico de geração do Pix</h3><Button size="sm" variant="outline" disabled={isFetching} onClick={() => void refetch()}><RefreshCw className={`h-4 w-4 ${isFetching ? 'animate-spin' : ''}`} />Atualizar</Button></div>
      {isLoading && <p role="status" className="p-3 text-sm text-muted-foreground">Carregando…</p>}
      {error && <p role="alert" className="p-3 text-sm text-destructive">Não foi possível carregar o histórico.</p>}
      {!isLoading && !error && !data.length && <p className="p-3 text-sm text-muted-foreground">Nenhuma tentativa ainda.</p>}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="text-left text-xs text-muted-foreground"><tr><th className="p-2">Quando</th><th className="p-2">Gateway</th><th className="p-2">Resultado</th><th className="p-2">Tempo gateway</th><th className="p-2">Total</th><th className="p-2">Motivo</th><th className="p-2">Pedido</th></tr></thead>
          <tbody>{data.slice(paging.start, paging.end).map(r => { const o = OUTCOME[r.outcome] ?? { label: r.outcome, cls: '' }; return <tr key={r.id} className="border-t">
            <td className="whitespace-nowrap p-2">{new Date(r.created_at).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' })}</td>
            <td className="p-2">{r.gateway === 'flevopag' ? 'FlevoPag' : r.gateway === 'pixnerva' ? 'PixNerva' : r.gateway === 'sagacepay' ? 'SagacePay' : r.gateway === 'freepay' ? 'FreePay Brasil' : r.gateway === 'kirvuspay' ? 'KirvusPay' : r.gateway === 'goatpay' ? 'GoatPayments' : r.gateway === 'lulapay' ? 'LulaPay' : r.gateway === 'riccopay' ? 'RiccoPay' : r.gateway === 'fruitfy' ? 'Fruitfy' : r.gateway}</td>
            <td className={`whitespace-nowrap p-2 font-semibold ${o.cls}`}>{o.label}{r.is_retry ? ' (repetição)' : ''}</td>
            <td className="p-2 tabular-nums">{secs(r.provider_ms)}</td>
            <td className="p-2 tabular-nums">{secs(r.total_ms)}</td>
            <td className="max-w-[220px] break-words p-2 text-muted-foreground">{r.outcome === 'sucesso' ? '' : r.reason}</td>
            <td className="p-2 font-mono text-xs text-muted-foreground">{r.order_id?.slice(0, 8)}</td>
          </tr>; })}</tbody>
        </table>
      </div>
      {paging.pages > 1 && <div className="flex items-center justify-center gap-2 border-t p-3"><Button variant="outline" disabled={paging.current === 0} onClick={() => setPage(paging.current - 1)}>Anterior</Button><span className="text-sm">{paging.current + 1} / {paging.pages}</span><Button variant="outline" disabled={paging.current + 1 >= paging.pages} onClick={() => setPage(paging.current + 1)}>Próxima</Button></div>}
    </Card>
  </div>;
}
