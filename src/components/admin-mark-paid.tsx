import { useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { useQueryClient } from '@tanstack/react-query';
import { CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { markPaidByReceipt } from '@/lib/receipts.functions';

export function AdminMarkPaid({ id, onDone }: { id: string; onDone?: () => void }) {
  const mark = useServerFn(markPaidByReceipt);
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function run() {
    if (!window.confirm('Confirmar que conferiu o comprovante e marcar este pedido como pago? Isso registra a venda no TikTok e no rastreio.')) return;
    setBusy(true); setError('');
    try { await mark({ data: { id } }); await qc.invalidateQueries(); onDone?.(); }
    catch (e) { setError(e instanceof Error ? e.message : 'Falha ao marcar como pago.'); }
    finally { setBusy(false); }
  }
  return <div className="space-y-1">
    <Button className="w-full" disabled={busy} onClick={() => void run()}><CheckCircle2 aria-hidden="true" />{busy ? 'Marcando…' : 'Marcar como pago'}</Button>
    {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
  </div>;
}
