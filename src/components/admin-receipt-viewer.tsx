import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogClose } from '@/components/ui/dialog';

// Shows a private receipt inside the panel (no new tab), so embedded previews and popup blockers cannot stop it.
export function useReceiptViewer() {
  const [file, setFile] = useState<{ url: string; pdf: boolean; name: string } | null>(null);
  const [loading, setLoading] = useState<string | null>(null);
  const [error, setError] = useState('');
  useEffect(() => () => { if (file) URL.revokeObjectURL(file.url); }, [file]);
  async function open(path: string, key = path) {
    setLoading(key); setError('');
    try {
      const { data, error: readError } = await supabase.storage.from('payment-receipts').download(path);
      if (readError || !data) throw new Error('Não foi possível abrir o comprovante. Tente novamente.');
      const pdf = data.type === 'application/pdf' || path.endsWith('.pdf');
      setFile({ url: URL.createObjectURL(pdf ? new Blob([data], { type: 'application/pdf' }) : data), pdf, name: path.split('/').pop() || 'comprovante' });
    } catch (e) { setError(e instanceof Error ? e.message : 'Falha ao abrir comprovante.'); }
    finally { setLoading(null); }
  }
  const viewer = <Dialog open={!!file} onOpenChange={o => { if (!o) setFile(null); }}>
    <DialogContent className="admin-black admin-dialog flex max-h-[90dvh] w-[calc(100vw-1.5rem)] max-w-3xl flex-col gap-3 overflow-hidden p-0 [&>button:last-child]:hidden">
      <DialogHeader className="flex flex-row items-center justify-between gap-2 border-b px-4 py-3 text-left">
        <DialogTitle>Comprovante</DialogTitle>
        <DialogClose asChild><Button variant="outline" size="sm" className="shrink-0">Fechar ✕</Button></DialogClose>
      </DialogHeader>
      <div className="min-h-0 flex-1 overflow-auto px-4">
      {file && (file.pdf
        ? <iframe title="Comprovante em PDF" src={file.url} className="h-[65dvh] w-full rounded-md border" />
        : <img src={file.url} alt="Comprovante enviado pelo cliente" className="mx-auto h-auto max-w-full rounded-md" />)}
      </div>
      {file && <div className="border-t px-4 py-3"><Button asChild variant="outline" className="w-full"><a href={file.url} download={file.name}>Baixar arquivo</a></Button></div>}
    </DialogContent>
  </Dialog>;
  return { open, loading, error, viewer };
}
