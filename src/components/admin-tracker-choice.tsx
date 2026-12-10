import { useEffect, useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { TRACKERS, type TrackerChoice } from '@/lib/integration-settings';
import { getActiveTracker, setActiveTracker } from '@/lib/integration-settings.functions';

export function AdminTrackerChoice() {
  const get = useServerFn(getActiveTracker);
  const set = useServerFn(setActiveTracker);
  const [active, setActive] = useState<TrackerChoice | null>(null);
  const [msg, setMsg] = useState('');
  const [saving, setSaving] = useState(false);
  useEffect(() => { get().then(r => setActive(r.active as TrackerChoice)).catch(() => setMsg('Não foi possível carregar.')); }, []);
  async function choose(id: TrackerChoice) {
    if (saving || id === active) return;
    setSaving(true); setMsg('Salvando…');
    try { await set({ data: { active: id } }); setActive(id); setMsg('Salvo. Vale em até 30 segundos.'); }
    catch { setMsg('Erro ao salvar.'); }
    finally { setSaving(false); }
  }
  return (
    <Card className="p-4 space-y-3">
      <div>
        <h3 className="font-semibold">Rastreio ativo</h3>
        <p className="text-sm opacity-70">Escolha qual serviço recebe os pedidos pagos para enviar o código de rastreio ao cliente.</p>
      </div>
      <div role="radiogroup" aria-label="Rastreio ativo" className="flex flex-wrap gap-2">
        {TRACKERS.map(t => (
          <Button key={t.id} role="radio" aria-checked={active === t.id} size="sm" variant={active === t.id ? 'default' : 'outline'} disabled={active === null || saving} onClick={() => void choose(t.id)}>{t.label}</Button>
        ))}
      </div>
      {msg && <p role="status" className="text-xs opacity-70">{msg}</p>}
    </Card>
  );
}
