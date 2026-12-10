import { useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { Sparkles, LoaderCircle, Copy, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { analyzeTikTokTest } from '@/lib/tiktok-diagnostic.functions';
import { sanitizeTestLogs } from '@/lib/tiktok-diagnostic';

export function TikTokTestDiagnostic() {
  const analyze = useServerFn(analyzeTikTokTest);
  const [logs, setLogs] = useState('');
  const [report, setReport] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  async function submit() {
    if (busy) return;
    setError(''); setReport(''); setCopied(false);
    let safe: string;
    try { safe = sanitizeTestLogs(logs); } catch { setError('Registros inválidos. Cole um objeto ou uma lista JSON válida.'); return; }
    setBusy(true);
    try {
      // Sensitive fields are removed before the request, then sanitized again server-side.
      const result = await analyze({ data: { logs: safe } });
      if (result.error) setError(result.error); else setReport(result.report ?? '');
    } catch { setError('Não foi possível analisar. Confira seu acesso e tente novamente.'); }
    finally { setBusy(false); }
  }
  return <section className="space-y-3 border-t pt-5">
    <h3 className="flex items-center gap-2 font-semibold"><Sparkles className="h-5 w-5 text-primary" />Diagnóstico de testes · Lovable AI</h3>
    <p className="text-sm text-muted-foreground">Análise dos registros informados, não verificação ao vivo. Não registra vendas nem altera campanhas. Cada análise usa créditos de Lovable AI.</p>
    <label htmlFor="tiktok-test-logs" className="block text-sm font-medium">Respostas e eventos de teste (JSON)</label>
    <Textarea id="tiktok-test-logs" value={logs} disabled={busy} maxLength={30000} onChange={e => setLogs(e.target.value)} className="min-h-48 resize-y font-mono text-sm" placeholder={'{"http_status":200,"response":{"code":0},"events":[{"event":"Purchase","properties":{"value":81.23,"currency":"BRL"}}]}'} />
    <p className="text-xs text-muted-foreground">Não cole chaves ou dados pessoais. Campos de clientes e identificadores são removidos antes da análise; registros não ficam salvos neste painel.</p>
    <div className="flex flex-wrap gap-2">
      <Button onClick={() => void submit()} disabled={busy || !logs.trim()}>{busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}{busy ? 'Analisando…' : 'Analisar registros'}</Button>
      <Button variant="outline" disabled={busy || (!logs && !report)} onClick={() => { setLogs(''); setReport(''); setError(''); }}><Trash2 className="h-4 w-4" />Limpar</Button>
    </div>
    {busy && <p role="status" className="text-sm text-muted-foreground">Conferindo evidências e parâmetros…</p>}
    {error && <p role="alert" className="break-words text-sm text-destructive">{error}</p>}
    {report && <div className="space-y-3 border-t pt-4"><div className="flex flex-wrap items-center justify-between gap-2"><h4 className="font-semibold">Resultado da análise</h4><Button size="sm" variant="outline" onClick={async () => { try { await navigator.clipboard.writeText(report); setCopied(true); } catch { setError('Não foi possível copiar; selecione o resultado.'); } }}><Copy className="h-4 w-4" />{copied ? 'Copiado' : 'Copiar'}</Button></div><div role="status" className="whitespace-pre-wrap break-words text-sm leading-relaxed">{report}</div></div>}
  </section>;
}