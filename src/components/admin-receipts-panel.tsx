import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { FileCheck, ExternalLink, PackageCheck, RefreshCw } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { readAdminHistory } from '@/lib/admin-pagination';
import { brasiliaDate } from '@/lib/admin-period';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useReceiptViewer } from '@/components/admin-receipt-viewer';

type ReceiptOrder = { id: string; amount: number; status: string; customer: { name?: string; email?: string; phone?: string } };

export function AdminReceiptsPanel({ orders, openOrder }: { orders: ReceiptOrder[]; openOrder: (id: string) => void }) {
  const [search, setSearch] = useState('');
  const [from, setFrom] = useState(() => brasiliaDate(new Date().toISOString()));
  const [to, setTo] = useState('');
  const [page, setPage] = useState(0);
  const receipts = useQuery({
    queryKey: ['admin-receipts'],
    queryFn: () => readAdminHistory((start, end, withCount) => supabase.from('payment_receipt_requests')
      .select('id,order_id,file_name,object_path,uploaded_at', withCount ? { count: 'exact' } : undefined)
      .not('uploaded_at', 'is', null).order('uploaded_at', { ascending: false })
      .order('id', { ascending: false }).range(start, end)),
    refetchInterval: 5000,
  });
  const orderMap = new Map(orders.map(order => [order.id, order]));
  const filtered = (receipts.data ?? []).filter(receipt => {
    const date = receipt.uploaded_at ? brasiliaDate(receipt.uploaded_at) : '';
    if ((from && date < from) || (to && date > to)) return false;
    const order = orderMap.get(receipt.order_id);
    const term = search.trim().toLowerCase();
    return !term || [receipt.order_id, receipt.file_name, order?.customer?.name, order?.customer?.email, order?.customer?.phone].some(value => value?.toLowerCase().includes(term));
  });
  const pages = Math.max(1, Math.ceil(filtered.length / 20));
  const currentPage = Math.min(page, pages - 1);
  const viewer = useReceiptViewer();
  const opening = viewer.loading;
  const openFile = (id: string, path: string) => viewer.open(path, id);
  const error = viewer.error;
  return <section className="space-y-4">
    <div className="flex items-center justify-between gap-3">
      <h2 className="flex items-center gap-2 text-xl font-bold"><FileCheck className="h-5 w-5 text-primary" />Comprovantes</h2>
      <Button variant="outline" size="icon" aria-label="Atualizar comprovantes" disabled={receipts.isFetching} onClick={() => void receipts.refetch()}><RefreshCw className={receipts.isFetching ? 'animate-spin' : ''} /></Button>
    </div>
    <div className="grid gap-2 sm:grid-cols-3">
      <Input aria-label="Buscar comprovantes" placeholder="Nome, telefone, pedido ou arquivo" value={search} onChange={e => { setSearch(e.target.value); setPage(0); }} />
      <Input type="date" aria-label="Comprovantes a partir de" value={from} onChange={e => { setFrom(e.target.value); setPage(0); }} />
      <Input type="date" aria-label="Comprovantes até" value={to} onChange={e => { setTo(e.target.value); setPage(0); }} />
    </div>
    {receipts.isPending ? <p role="status" className="text-sm text-muted-foreground">Consultando comprovantes…</p> : receipts.isError ? <p role="alert" className="text-sm text-destructive">Não foi possível carregar os comprovantes. Atualize para tentar novamente.</p> : <>
      <p className="text-sm text-muted-foreground">{filtered.length} comprovantes recebidos</p>
      {filtered.length === 0 ? <div className="flex flex-col items-center gap-3 border-y py-12 text-muted-foreground"><FileCheck className="h-10 w-10" /><p>Nenhum comprovante neste período.</p></div> : <div className="divide-y border-y">
        {filtered.slice(currentPage * 20, currentPage * 20 + 20).map(receipt => {
          const order = orderMap.get(receipt.order_id);
          return <article key={receipt.id} className="grid min-w-0 gap-3 py-4 sm:grid-cols-[minmax(0,1fr)_auto]">
            <div className="min-w-0 space-y-1">
              <h3 className="break-words font-semibold">{order?.customer?.name || 'Pedido'} · {order ? (order.amount / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) : 'Carregando pedido…'}</h3>
              <p className="break-all text-sm">{receipt.file_name}</p>
              <p className="text-xs text-muted-foreground">{receipt.uploaded_at && new Date(receipt.uploaded_at).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })}</p>
              <p className="break-all text-xs text-muted-foreground">Pedido {receipt.order_id}</p>
              <p className="text-sm">{order?.status === 'approved' ? 'Pagamento confirmado' : order?.status === 'pending' ? 'Aguardando pagamento' : order ? 'Pagamento: ' + order.status : 'Consultando pagamento…'}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="outline" disabled={!order} onClick={() => openOrder(receipt.order_id)}><PackageCheck />Ver pedido</Button>
              <Button disabled={!receipt.object_path || opening !== null} onClick={() => receipt.object_path && void openFile(receipt.id, receipt.object_path)}><ExternalLink />{opening === receipt.id ? 'Abrindo…' : 'Abrir comprovante'}</Button>
            </div>
          </article>;
        })}
      </div>}
      {pages > 1 && <div className="flex flex-wrap items-center justify-between gap-2"><Button variant="outline" disabled={currentPage === 0} onClick={() => setPage(currentPage - 1)}>Anterior</Button><span className="text-sm">{currentPage + 1} de {pages}</span><Button variant="outline" disabled={currentPage + 1 >= pages} onClick={() => setPage(currentPage + 1)}>Próxima</Button></div>}
    </>}
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    {viewer.viewer}
  </section>;
}