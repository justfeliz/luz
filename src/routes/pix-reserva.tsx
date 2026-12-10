import { createFileRoute } from '@tanstack/react-router';
import { useEffect, useRef, useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { createExternalPix, checkExternalPix, listExternalSales } from '@/lib/pix-externo.functions';
import { helmetModels, helmetSizes, unitPrice } from '@/lib/checkout-rules';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export const Route = createFileRoute('/pix-reserva')({
  head: () => ({ meta: [
    { title: 'Checkout reserva – Luzevela' }, { name: 'description', content: 'Pagamento por Pix da Luzevela.' },
    { property: 'og:title', content: 'Checkout reserva – Luzevela' }, { property: 'og:description', content: 'Pagamento por Pix da Luzevela.' },
    { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }, { name: 'robots', content: 'noindex' },
  ] }),
  component: PixReserva,
});

const brl = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

function PixReserva() {
  const create = useServerFn(createExternalPix); const check = useServerFn(checkExternalPix);
  const [f, setF] = useState({ name: '', email: '', phone: '', model: helmetModels[0] as string, size: '58' });
  const [pix, setPix] = useState<{ id: string; code: string; proof: string } | null>(null);
  const [qr, setQr] = useState(''); const [paid, setPaid] = useState(false);
  const [busy, setBusy] = useState(false); const [err, setErr] = useState('');

  useEffect(() => { if (!pix) return; import('qrcode').then(q => q.toDataURL(pix.code, { width: 260 })).then(setQr);
    const t = setInterval(async () => { const r = await check({ data: { id: pix.id, proof: pix.proof } }).catch(() => null); if (r?.paid) { setPaid(true); clearInterval(t); } }, 5000);
    return () => clearInterval(t); }, [pix]);

  async function submit(e: React.FormEvent) { e.preventDefault(); setBusy(true); setErr('');
    try { setPix(await create({ data: f })); } catch (x) { setErr(x instanceof Error ? x.message : 'Erro'); } finally { setBusy(false); } }

  return (
    <main className="mx-auto max-w-md space-y-6 p-4">
      <h1 className="text-2xl font-bold">Pagamento por Pix</h1>
      {!pix ? (
        <form onSubmit={submit} className="space-y-3">
          <Input required placeholder="Nome completo" value={f.name} onChange={e => setF({ ...f, name: e.target.value })} />
          <Input required type="email" placeholder="E-mail" value={f.email} onChange={e => setF({ ...f, email: e.target.value })} />
          <Input required placeholder="Telefone com DDD" value={f.phone} onChange={e => setF({ ...f, phone: e.target.value })} />
          <select className="w-full rounded-md border bg-background p-2" value={f.model} onChange={e => setF({ ...f, model: e.target.value })}>
            {helmetModels.map(m => <option key={m}>{m}</option>)}</select>
          <select className="w-full rounded-md border bg-background p-2" value={f.size} onChange={e => setF({ ...f, size: e.target.value })}>
            {helmetSizes.map(s => <option key={s} value={s}>Tamanho {s}</option>)}</select>
          <p className="font-semibold">Total: {brl(unitPrice)}</p>
          {err && <p className="text-destructive">{err}</p>}
          <Button type="submit" className="w-full" disabled={busy}>{busy ? 'Gerando Pix…' : 'Gerar Pix'}</Button>
        </form>
      ) : paid ? <p className="text-xl font-semibold text-primary">Pagamento confirmado! Obrigado.</p> : (
        <div className="space-y-3 text-center">
          {qr && <img src={qr} alt="QR Code Pix" className="mx-auto" />}
          <textarea readOnly className="w-full rounded-md border bg-muted p-2 text-xs" rows={4} value={pix.code} />
          <Button onClick={() => navigator.clipboard.writeText(pix.code)}>Copiar código</Button>
          <p className="text-sm text-muted-foreground">Aguardando pagamento…</p>
        </div>
      )}
      <Vendas />
    </main>
  );
}

function Vendas() {
  const list = useServerFn(listExternalSales); const pw = useRef('');
  const [rows, setRows] = useState<Awaited<ReturnType<typeof listExternalSales>> | null>(null); const [err, setErr] = useState('');
  async function load() { setErr(''); try { setRows(await list({ data: { password: pw.current } })); } catch (x) { setErr(x instanceof Error ? x.message : 'Erro'); } }
  return (
    <details className="rounded-md border p-3">
      <summary className="cursor-pointer font-semibold">Conferir vendas (dono)</summary>
      <div className="mt-3 flex gap-2"><Input type="password" placeholder="Senha" onChange={e => { pw.current = e.target.value; }} /><Button onClick={load}>Ver</Button></div>
      {err && <p className="text-destructive">{err}</p>}
      {rows && <ul className="mt-3 space-y-1 text-sm">
        <li className="font-semibold">Pagas: {rows.filter(r => /paid|approved|completed/i.test(r.status)).length} de {rows.length}</li>
        {rows.map(r => <li key={r.id} className="flex justify-between gap-2 border-b py-1"><span>{r.name || '—'} · {r.createdAt.slice(0, 16).replace('T', ' ')}</span><span>{brl(r.amount)} · {r.status}</span></li>)}
      </ul>}
    </details>
  );
}
