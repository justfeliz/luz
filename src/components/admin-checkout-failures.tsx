import { useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { Sparkles, LoaderCircle, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { analyzeCheckoutFailures } from '@/lib/checkout-failures.functions';

export function AdminCheckoutFailures() {
  const analyze = useServerFn(analyzeCheckoutFailures);
  const [report, setReport] = useState('');
  const [days, setDays] = useState(7);
  const [analysis, setAnalysis] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit() {
    if (busy) return;
    setBusy(true); setError(''); setAnalysis('');
    try {
      const r = await analyze({ data: { report, days } });
      if (r.error) setError(r.error); else setAnalysis(r.analysis ?? '');
    } catch { setError('Não foi possível analisar. Confira seu acesso e tente novamente.'); }
    finally { setBusy(false); }
  }
  return <Card className="space-y-3 p-4">
    <h3 className="flex items-center gap-2 font-semibold"><Sparkles className="h-5 w-5 text-primary" />Falhas no checkout · análise com IA</h3>
    <p className="text-sm text-muted-foreground">Descreva o que clientes ou a equipe relataram. A IA cruza com os números dos pedidos e do funil (sem nomes, contatos ou endereços) e sugere ações. Cada análise usa créditos de Lovable AI.</p>
    <label htmlFor="failure-report" className="block text-sm font-medium">Relatos de falha</label>
    <Textarea id="failure-report" value={report} disabled={busy} maxLength={4000} onChange={e => setReport(e.target.value)} className="min-h-36 resize-y text-sm" placeholder="Ex.: 3 clientes disseram que o Pix não gerou à noite; uma cliente no iPhone disse que o teclado cobria o botão." />
    <div className="flex flex-wrap items-center gap-2">
      <label htmlFor="failure-days" className="text-sm">Período</label>
      <select id="failure-days" value={days} disabled={busy} onChange={e => setDays(Number(e.target.value))} className="h-9 rounded-md border bg-background px-2 text-sm">
        <option value={1}>Hoje e ontem</option><option value={7}>7 dias</option><option value={14}>14 dias</option><option value={30}>30 dias</option>
      </select>
      <Button onClick={() => void submit()} disabled={busy || report.trim().length < 5}>{busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}{busy ? 'Analisando…' : 'Analisar falhas'}</Button>
      <Button variant="outline" disabled={busy || (!report && !analysis)} onClick={() => { setReport(''); setAnalysis(''); setError(''); }}><Trash2 className="h-4 w-4" />Limpar</Button>
    </div>
    {busy && <p role="status" className="text-sm text-muted-foreground">Cruzando relatos com pedidos e funil…</p>}
    {error && <p role="alert" className="break-words text-sm text-destructive">{error}</p>}
    {analysis && <div className="whitespace-pre-wrap break-words rounded-md border p-3 text-sm leading-relaxed">{analysis}</div>}
  </Card>;
}
