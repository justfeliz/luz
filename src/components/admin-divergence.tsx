import { useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { analyzePaymentDivergence } from '@/lib/payment-divergence.functions';

export function AdminDivergence() {
  const run = useServerFn(analyzePaymentDivergence);
  const [text, setText] = useState('');
  const [hours, setHours] = useState(24);
  const [busy, setBusy] = useState(false);
  const [report, setReport] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const submit = async () => {
    setBusy(true); setErr(null); setReport(null);
    try { const r = await run({ data: { description: text, hours } }); setReport(r.report); setErr(r.error); }
    catch { setErr('Não foi possível analisar agora.'); }
    finally { setBusy(false); }
  };
  return <Card className="space-y-3 p-4">
    <div><h3 className="font-semibold">Analisar divergência com IA</h3>
      <p className="text-sm text-muted-foreground">Descreva o que não bate (ex.: "Alexsander pagou R$ 68,95 às 14:05 e não contou"). A IA lê os pedidos, tentativas de Pix e avisos e explica a causa provável.</p></div>
    <textarea aria-label="Descrição da divergência" value={text} onChange={(e) => setText(e.target.value)} rows={4} maxLength={2000}
      className="w-full rounded-md border bg-background p-2 text-sm" placeholder="O que aconteceu?" />
    <div className="flex flex-wrap items-center gap-2">
      <label className="text-sm">Período
        <select aria-label="Período" value={hours} onChange={(e) => setHours(Number(e.target.value))} className="ml-2 rounded-md border bg-background p-1 text-sm">
          <option value={6}>6 horas</option><option value={24}>24 horas</option><option value={72}>3 dias</option><option value={168}>7 dias</option>
        </select></label>
      <Button size="sm" disabled={busy || text.trim().length < 10} onClick={() => void submit()}><Sparkles className="h-4 w-4" />{busy ? 'Analisando…' : 'Analisar'}</Button>
    </div>
    {err && <p role="alert" className="text-sm text-destructive">{err}</p>}
    {report && <pre className="whitespace-pre-wrap rounded-md border bg-muted/40 p-3 font-sans text-sm">{report}</pre>}
  </Card>;
}
