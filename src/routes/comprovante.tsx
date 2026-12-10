import { createFileRoute } from '@tanstack/react-router';
import { useEffect,useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { ReceiptUpload } from '@/components/receipt-upload';
import { Button } from '@/components/ui/button';
import { receiptAccess } from '@/lib/receipt-rules';
import { receiptInfo } from '@/lib/receipts.functions';
import { storeAvatar } from '@/lib/store-brand';

export const Route = createFileRoute('/comprovante')({
  head:() => ({ meta:[
    { title:'Enviar comprovante | Luzevela' },
    { name:'description',content:'Envio privado de comprovante de pagamento para a Luzevela.' },
    { property:'og:title',content:'Comprovante de pagamento | Luzevela' },
    { property:'og:description',content:'Envie seu comprovante de pagamento com segurança.' },
    { property:'og:type',content:'website' },{ name:'twitter:card',content:'summary' },{ name:'robots',content:'noindex, nofollow' },
    { name:'referrer',content:'no-referrer' },
    ...(storeAvatar.startsWith('https://') ? [{ property:'og:image',content:storeAvatar },{ name:'twitter:image',content:storeAvatar }] : []),
  ] }),component:ReceiptPage,
});
function ReceiptPage() {
  const info = useServerFn(receiptInfo);
  const [access,setAccess] = useState<{ token:string }|null>(null);
  const [uploaded,setUploaded] = useState(false);
  const [pix,setPix] = useState<{ code:string;amount:number }|null>(null);
  const [copied,setCopied] = useState(false);
  const [error,setError] = useState('');
  useEffect(() => {
    let live=true;
    const capability = new URLSearchParams(window.location.search).get('c') || window.location.hash.slice(1) || sessionStorage.getItem('maxforca-receipt-access') || '';
    const token = capability.split('.').pop();
    window.history.replaceState(null,'',window.location.pathname);
    const parsed=receiptAccess.safeParse({ token });
    if (!parsed.success) {setError('Abra o link de comprovante recebido da loja.');return;}
    sessionStorage.setItem('maxforca-receipt-access',capability);
    void info({ data:parsed.data }).then(result => {if(live){setUploaded(result.uploaded);setPix(result.pix);setAccess(parsed.data);}}).catch(() => {if(live)setError('Link inválido ou vencido. Solicite um novo link à loja.');});
    return () => {live=false;};
  },[info]);
  async function copyPix() {
    if (!pix) return;
    try { await navigator.clipboard.writeText(pix.code); }
    catch {
      const area=document.createElement('textarea'); area.value=pix.code; document.body.appendChild(area); area.select(); document.execCommand('copy'); area.remove();
    }
    setCopied(true); setTimeout(() => setCopied(false),2500);
  }
  return <main className="mx-auto min-h-screen max-w-md bg-background px-5 py-8 text-foreground">
    <header className="flex items-center gap-3 border-b pb-5"><img src={storeAvatar} alt="Luzevela" width={44} height={44} className="h-11 w-11 rounded-full"/><span className="font-semibold">Luzevela</span></header>
    {pix && <section className="mt-8 rounded-xl border p-4">
      <h2 className="text-lg font-bold">Pagar com Pix</h2>
      <p className="mt-1 text-sm text-muted-foreground">Valor: <strong className="text-foreground">{(pix.amount/100).toLocaleString('pt-BR',{ style:'currency',currency:'BRL' })}</strong>. Copie o código e cole no app do seu banco, em Pix Copia e Cola.</p>
      <button type="button" onClick={() => void copyPix()} aria-label="Copiar código Pix" className="mt-3 block w-full break-all rounded-md border-2 border-dashed border-primary bg-muted p-3 text-left font-mono text-xs">{pix.code}<span className="mt-2 block font-sans text-xs font-semibold text-primary">Toque no código para copiar</span></button>
      <Button variant="shop" className="mt-3 w-full" onClick={() => void copyPix()}>{copied ? 'Código copiado' : 'Copiar Pix'}</Button>
    </section>}
    <h1 className="mb-6 mt-8 text-2xl font-bold">Enviar comprovante</h1>
    {access ? <ReceiptUpload access={access} alreadyUploaded={uploaded}/> : <p role={error?'alert':'status'} className="text-sm text-muted-foreground">{error || 'Conferindo seu link…'}</p>}
  </main>;
}