import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { Copy,ExternalLink,MessageCircle,FileCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { prepareReminder,listReceipts } from '@/lib/receipts.functions';
import { useReceiptViewer } from '@/components/admin-receipt-viewer';

export function AdminOrderContact({ id,status }: { id:string;status:string }) {
  const prepare = useServerFn(prepareReminder);
  const list = useServerFn(listReceipts);
  const receipts=useQuery({ queryKey:['order-receipts',id],queryFn:() => list({data:{id}}),refetchInterval:15000 });
  const [message,setMessage] = useState<{ phone:string;message:string }|null>(null);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  const [copied,setCopied] = useState(false);
  async function prepareMessage() {
    setBusy(true);setError('');
    try {setMessage(await prepare({data:{id}}));} catch(e) {setError(e instanceof Error?e.message:'Não foi possível preparar a mensagem.');}
    finally {setBusy(false);}
  }
  const viewer = useReceiptViewer();
  const view = (path:string) => viewer.open(path);
  return <section className="space-y-3 border-y py-4">
    <h3 className="flex items-center gap-2 font-semibold"><MessageCircle className="h-4 w-4"/>Atendimento e comprovantes</h3>
    {['pending','processing','under_review'].includes(status) && <Button variant="outline" disabled={busy} className="w-full" onClick={() => void prepareMessage()}><MessageCircle/>{busy?'Preparando…':'Preparar mensagem de WhatsApp'}</Button>}
    {message && ['pending','processing','under_review'].includes(status) && <>
      <textarea aria-label="Mensagem de WhatsApp do pedido" readOnly value={message.message} className="h-52 w-full rounded-md border bg-background p-3 text-sm"/>
      <div className="grid gap-2 sm:grid-cols-2"><Button variant="outline" onClick={async () => {try {await navigator.clipboard.writeText(message.message);setCopied(true);}catch{setError('Selecione a mensagem e copie manualmente.');}}}><Copy/>{copied?'Copiada':'Copiar mensagem'}</Button><Button asChild><a href={`https://api.whatsapp.com/send?phone=${message.phone}&text=${encodeURIComponent(message.message)}`} target="_blank" rel="noopener noreferrer"><ExternalLink/>Abrir WhatsApp</a></Button></div>
    </>}
    {receipts.isPending ? <p role="status" className="text-xs text-muted-foreground">Consultando comprovantes…</p> : receipts.isError ? <p role="alert" className="text-sm text-destructive">Falha ao consultar comprovantes.</p> : receipts.data?.length ? receipts.data.map(row => <div key={row.id} className="flex min-w-0 items-center gap-2 border-b py-2"><FileCheck className="h-4 w-4 shrink-0"/><div className="min-w-0 flex-1"><p className="break-all text-sm">{row.file_name}</p><p className="text-xs text-muted-foreground">{row.uploaded_at && new Date(row.uploaded_at).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'})}</p></div>{row.object_path && <Button size="icon" variant="ghost" aria-label="Abrir comprovante" onClick={() => row.object_path && void view(row.object_path)}><ExternalLink/></Button>}</div>) : <p className="text-xs text-muted-foreground">Nenhum comprovante recebido.</p>}
    {(error || viewer.error) && <p role="alert" className="break-words text-sm text-destructive">{error || viewer.error}</p>}
    {viewer.viewer}
  </section>;
}