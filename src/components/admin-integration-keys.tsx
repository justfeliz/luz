import { useEffect, useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { INTEGRATION_KEYS } from '@/lib/integration-settings';
import { listIntegrationSettings, saveIntegrationSetting } from '@/lib/integration-settings.functions';

type Row = { key: string; panel: boolean; updatedAt: string | null; secret: boolean };

export function AdminIntegrationKeys() {
  const list = useServerFn(listIntegrationSettings);
  const save = useServerFn(saveIntegrationSetting);
  const [rows, setRows] = useState<Row[]>([]);
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [saving, setSaving] = useState<string | null>(null);
  async function load() {
    setLoading(true); setLoadError(false);
    try { setRows(await list()); }
    catch { setLoadError(true); }
    finally { setLoading(false); }
  }
  useEffect(() => { void load(); }, []);

  async function submit(key: string, value: string) {
    if (saving !== null) return;
    setSaving(key);
    setMsg(m => ({ ...m, [key]: 'Salvando…' }));
    try { await save({ data: { key, value } }); setDraft(d => ({ ...d, [key]: '' })); setMsg(m => ({ ...m, [key]: value ? 'Salvo. Vale em até 30 segundos.' : 'Removido do painel.' })); await load(); }
    catch { setMsg(m => ({ ...m, [key]: 'Erro ao salvar.' })); }
    finally { setSaving(null); }
  }

  return (
    <Card className="p-4 space-y-4">
      <div>
        <h3 className="font-semibold">Chaves das integrações</h3>
        <p className="text-sm opacity-70">Por segurança, a chave salva nunca é mostrada de novo. Digite uma nova para trocar. A chave do painel tem prioridade sobre a das configurações do projeto.</p>
        {loading && <p role="status" className="text-sm text-muted-foreground">Consultando configurações…</p>}
        {loadError && <div role="alert" className="text-sm text-destructive">Não foi possível carregar as chaves. <Button size="sm" variant="outline" onClick={() => void load()}>Tentar novamente</Button></div>}
      </div>
      {INTEGRATION_KEYS.map(({ key, label }) => {
        const r = rows.find(x => x.key === key);
        const status = loading ? 'Consultando…' : loadError ? 'Consulta indisponível' : r?.panel ? 'Configurada no painel' : r?.secret ? 'Configurada no projeto' : 'Não configurada';
        return (
          <div key={key} className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto] items-end border-t pt-3">
            <label className="min-w-0 space-y-1">
              <span className="text-sm font-medium">{label}</span>
              <span className={`ml-2 text-xs ${loading || loadError ? 'text-muted-foreground' : r?.panel || r?.secret ? 'text-primary' : 'text-destructive'}`}>{status}</span>
              <Input type="password" autoComplete="off" placeholder="Nova chave" disabled={saving !== null} value={draft[key] ?? ''} onChange={e => setDraft(d => ({ ...d, [key]: e.target.value }))} />
              {msg[key] && <span className="block text-xs opacity-70">{msg[key]}</span>}
            </label>
            <div className="flex gap-2 shrink-0">
              <Button size="sm" disabled={loading || loadError || saving !== null || !draft[key]?.trim()} onClick={() => { const value = draft[key]?.trim(); if (value) void submit(key, value); }}>{saving === key ? 'Salvando…' : 'Salvar'}</Button>
              {r?.panel && <Button size="sm" variant="outline" disabled={loading || loadError || saving !== null} onClick={() => void submit(key, '')}>Remover</Button>}
            </div>
          </div>
        );
      })}
    </Card>
  );
}
