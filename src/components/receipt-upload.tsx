import { useEffect, useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { Camera, Check, FileText, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { uploadReceipt } from '@/lib/receipts.functions';
import { MAX_RECEIPT_BYTES, receiptType } from '@/lib/receipt-rules';

export function ReceiptUpload({ access, alreadyUploaded = false }: { access:{ id?:string;token:string }; alreadyUploaded?:boolean }) {
  const upload = useServerFn(uploadReceipt);
  const [file,setFile] = useState<File|null>(null);
  const [busy,setBusy] = useState(false);
  const [done,setDone] = useState(alreadyUploaded);
  const [error,setError] = useState('');
  const [preview,setPreview] = useState('');
  useEffect(() => { if (!file || !file.type.startsWith('image/')) { setPreview(''); return; } const u=URL.createObjectURL(file); setPreview(u); return () => URL.revokeObjectURL(u); },[file]);
  async function submit() {
    if (!file || busy) return;
    setBusy(true);setError('');
    try {
      const bytes = file.type.startsWith('image/') && (file.size > MAX_RECEIPT_BYTES || !['image/jpeg','image/png'].includes(file.type)) ? await shrink(file) : new Uint8Array(await file.arrayBuffer());
      if (bytes.length > MAX_RECEIPT_BYTES) throw new Error('O arquivo deve ter até 2 MB.');
      receiptType(bytes);
      let binary = '';
      for (let i=0;i<bytes.length;i+=8192) binary += String.fromCharCode(...bytes.subarray(i,i+8192));
      await upload({ data:{ ...access,name:file.name.slice(0,120),base64:btoa(binary) } });
      setDone(true);
    } catch (e) { setError(e instanceof Error ? e.message : 'Não foi possível enviar. Tente novamente.'); }
    finally { setBusy(false); }
  }
  return <section className="space-y-3 border-y py-5">
    <h2 className="text-base font-semibold">Comprovante de pagamento</h2>
    {done ? <p role="status" className="flex items-center gap-2 text-tt-green"><Check className="h-5 w-5"/>Comprovante recebido para conferência.</p> : <>
      <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-primary bg-muted/40 p-4 text-center text-sm">
        <input aria-label="Foto ou arquivo do comprovante" type="file" accept="image/*,application/pdf" disabled={busy} className="sr-only" onChange={e => {setFile(e.target.files?.[0] ?? null);setError('');}}/>
        {preview ? <img src={preview} alt="Prévia do comprovante" className="max-h-72 w-auto rounded-md"/> : file ? <FileText className="h-10 w-10 text-primary"/> : <Camera className="h-10 w-10 text-primary"/>}
        <span className="font-semibold">{file ? file.name : 'Toque aqui para colocar a foto do comprovante'}</span>
        <span className="text-xs text-muted-foreground">{file ? 'Toque para trocar' : 'Foto, print ou PDF'}</span>
      </label>
      <Button variant="shop" disabled={!file || busy} className="h-12 w-full" onClick={() => void submit()}><Upload className="h-4 w-4"/>{busy ? 'Enviando…' : 'Enviar comprovante'}</Button>
    </>}
    <p className="text-xs leading-relaxed text-muted-foreground">O comprovante fica privado para a loja. Seu pagamento só será confirmado após a confirmação bancária.</p>
    {error && <p role="alert" className="break-words text-sm text-destructive">{error}</p>}
  </section>;
}
// Phone photos are often larger than the limit; re-encode as JPEG so customers can send them as taken.
async function shrink(file: File) {
  const img = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(img.width, img.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(img.width * scale); canvas.height = Math.round(img.height * scale);
  canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob>((ok, fail) => canvas.toBlob(b => b ? ok(b) : fail(new Error('Não foi possível ler a foto.')), 'image/jpeg', 0.82));
  return new Uint8Array(await blob.arrayBuffer());
}
