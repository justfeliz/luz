import { useState } from 'react';
import { ChevronDown, Copy, Link2, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { buildCampaignLink, defaultCampaignPreset, storeCampaignTargets, type ConflictMode } from '@/lib/campaign-links';
import { SITE_ORIGIN } from '@/lib/site-origin';

const FIELDS = [
  ['utm_source', 'Origem', 'tiktok'],
  ['utm_medium', 'Meio', 'cpc'],
  ['utm_campaign', 'Campanha', 'natal-2026'],
  ['utm_content', 'Criativo', 'video-15s'],
  ['utm_term', 'Palavra-chave', 'lanterna tatica'],
  ['src', 'Código da loja', 'tt'],
] as const;

type FieldKey = (typeof FIELDS)[number][0];

async function copyText(text: string) {
  try { await navigator.clipboard.writeText(text); return true; } catch { return false; }
}

export function AdminLinkGenerator() {
  const [preset, setPreset] = useState(() => defaultCampaignPreset());
  const [extra, setExtra] = useState(() => defaultCampaignPreset().extra ?? []);
  const [mode, setMode] = useState<ConflictMode>('keep');
  const [single, setSingle] = useState('');
  const [result, setResult] = useState<ReturnType<typeof buildCampaignLink> | null>(null);
  const [batch, setBatch] = useState<{ label: string; url: string; ok: boolean; error?: string }[]>([]);
  const [copied, setCopied] = useState<string | null>(null);

  const campaignPreset = { ...preset, extra };

  function setField(key: FieldKey, value: string) { setPreset(p => ({ ...p, [key]: value })); }
  function setExtraRow(i: number, part: 'key' | 'value', value: string) {
    setExtra(rows => rows.map((r, j) => (j === i ? { ...r, [part]: value } : r)));
  }

  async function copy(label: string, text: string) {
    if (await copyText(text)) { setCopied(label); window.setTimeout(() => setCopied(null), 2000); }
  }

  function generateSingle() {
    setResult(buildCampaignLink(single, campaignPreset, mode));
    setBatch([]);
  }

  function generateBatch() {
    setSingle(''); setResult(null);
    const origin = result?.ok ? new URL(result.url).origin : SITE_ORIGIN;
    setBatch(storeCampaignTargets(origin).map(t => {
      const r = buildCampaignLink(t.url, campaignPreset, mode);
      return r.ok ? { label: t.label, url: r.url, ok: true } : { label: t.label, url: t.url, ok: false, error: r.error };
    }));
  }

  const allLinks = batch.filter(b => b.ok).map(b => b.url).join('\n');

  return (
    <div className="space-y-4">
      <section className="space-y-3">
        <h2 className="text-base font-bold">Gerar link com parâmetros · TikTok</h2>
        <form className="flex flex-col gap-2 sm:flex-row" onSubmit={e => { e.preventDefault(); generateSingle(); }}>
          <Input aria-label="Link do produto ou da loja" type="url" required value={single} onChange={e => { setSingle(e.target.value); setResult(null); }} placeholder="https://luzevela.com/" className="h-10 min-w-0 flex-1 text-sm" />
          <Button type="submit" disabled={!single.trim()}><Link2 className="size-4" />Gerar</Button>
        </form>
        {result && !result.ok && <p role="alert" className="text-sm text-destructive">{result.error}</p>}
        {result && result.ok && (
          <div className="space-y-2" aria-live="polite">
            <label className="block space-y-1 text-xs font-semibold">
              <span>Link pronto para o anúncio</span>
              <textarea aria-label="Link gerado" readOnly value={result.url} className="min-h-32 w-full resize-y rounded-md border border-input bg-background p-3 text-sm text-foreground" />
            </label>
            <Button onClick={() => copy('single', result.url)}><Copy className="size-4" />{copied === 'single' ? 'Copiado!' : 'Copiar link'}</Button>
            <p className="text-xs text-muted-foreground">Os nomes e IDs serão preenchidos pelo TikTok no clique do anúncio. A geração não confirma atribuição de vendas.</p>
            {result.kept.length > 0 && <p className="text-xs text-muted-foreground">Mantidos do link: {result.kept.join(', ')}</p>}
            {result.warnings.map(w => <p key={w} className="text-xs text-destructive">{w}</p>)}
          </div>
        )}
      </section>

      <details className="border-t pt-3">
        <summary className="flex cursor-pointer items-center gap-2 text-sm font-semibold"><ChevronDown className="size-4" />Ajustes avançados</summary>
        <div className="mt-3 space-y-3">
        <div>
          <h2 className="text-base font-bold">Parâmetros da campanha</h2>
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          {FIELDS.map(([key, label, hint]) => (
            <label key={key} className="space-y-1 text-xs">
              <span className="text-muted-foreground">{label} <span className="opacity-70">({key})</span></span>
              <Input value={preset[key] ?? ''} onChange={e => setField(key, e.target.value)} placeholder={hint} className="h-9 text-sm" />
            </label>
          ))}
        </div>
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground">Parâmetros extras</p>
          {extra.map((row, i) => (
            <div key={i} className="flex gap-2">
              <Input value={row.key} onChange={e => setExtraRow(i, 'key', e.target.value)} placeholder="nome" className="h-9 w-40 text-sm" />
              <Input value={row.value} onChange={e => setExtraRow(i, 'value', e.target.value)} placeholder="valor" className="h-9 flex-1 text-sm" />
              <Button size="icon" variant="outline" aria-label={`Remover parâmetro ${row.key || i + 1}`} title="Remover parâmetro" onClick={() => setExtra(rows => rows.filter((_, j) => j !== i))}><Trash2 className="size-4" /></Button>
            </div>
          ))}
          <Button size="sm" variant="outline" onClick={() => setExtra(rows => [...rows, { key: '', value: '' }])}><Plus className="size-4" />Adicionar parâmetro</Button>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-muted-foreground">Se o link já tiver um desses:</span>
          <Button size="sm" variant={mode === 'keep' ? 'default' : 'outline'} onClick={() => setMode('keep')}>Manter o que o link já tem</Button>
          <Button size="sm" variant={mode === 'replace' ? 'default' : 'outline'} onClick={() => setMode('replace')}>Trocar pelo valor acima</Button>
        </div>
        </div>
      </details>

      <Card className="space-y-3 border-2 p-4">
        <div>
          <h2 className="text-base font-bold">Todos os produtos da loja</h2>
          <p className="text-xs text-muted-foreground">Gera um link para a página inicial e para cada produto, com os mesmos parâmetros.</p>
        </div>
        <Button size="sm" onClick={generateBatch}>Gerar para todos</Button>
        {batch.length > 0 && (
          <div className="space-y-2">
            {batch.map(b => (
              <div key={b.label} className="space-y-1 rounded-md border p-3">
                <p className="text-xs font-semibold">{b.label}</p>
                {b.ok
                  ? <p className="break-all text-sm">{b.url}</p>
                  : <p role="alert" className="text-sm text-destructive">{b.error}</p>}
                {b.ok && <Button size="sm" variant="outline" onClick={() => copy(b.label, b.url)}>{copied === b.label ? 'Copiado!' : 'Copiar'}</Button>}
              </div>
            ))}
            <Button size="sm" onClick={() => copy('all', allLinks)}>{copied === 'all' ? 'Copiado!' : 'Copiar todos'}</Button>
          </div>
        )}
      </Card>
    </div>
  );
}
