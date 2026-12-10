import { useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { prepareReceipt } from '@/lib/receipts.functions';
import { ReceiptUpload } from './receipt-upload';
export function PixReceipt({ access }: { access:{ id:string;token:string } }) {
  const prepare = useServerFn(prepareReceipt);
  const [receipt,setReceipt] = useState<{ id:string;token:string }|null>(null);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  async function open() {
    setBusy(true);setError('');
    try { setReceipt(await prepare({ data:access })); }
    catch { setError('Não foi possível abrir o envio. Tente novamente.'); }
    finally { setBusy(false); }
  }
  return <div className="mx-4 mt-4">{receipt ? <ReceiptUpload access={receipt}/> : <Button variant="outline" disabled={busy} className="h-12 w-full" onClick={() => void open()}><Upload/>{busy ? 'Preparando…' : 'Já paguei · Enviar comprovante'}</Button>}{error && <p role="alert" className="mt-2 text-sm text-destructive">{error}</p>}</div>;
}