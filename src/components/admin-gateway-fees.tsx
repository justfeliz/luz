import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { getGatewayFees, saveGatewayFee } from '@/lib/admin.functions';
import { gatewayFeeCents, type GatewayFees } from '@/lib/gateway-fees';

type GatewayOption = { id: string; name: string; configured: boolean };
const brl = (c: number) => (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const num = (v: string) => Number(v.replace(',', '.'));

function FeeRow({ g, fee, onSaved }: { g: GatewayOption; fee: GatewayFees[string] | undefined; onSaved: (f: GatewayFees) => void }) {
  const save = useServerFn(saveGatewayFee);
  const [pct, setPct] = useState(fee ? String(fee.percent).replace('.', ',') : '');
  const [fixed, setFixed] = useState(fee ? (fee.fixedCents / 100).toFixed(2).replace('.', ',') : '');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const p = pct.trim() ? num(pct) : 0; const f = fixed.trim() ? Math.round(num(fixed) * 100) : 0;
  const valid = Number.isFinite(p) && p >= 0 && p <= 100 && Number.isFinite(f) && f >= 0 && f <= 100000;
  const example = valid ? gatewayFeeCents(6800, { percent: p, fixedCents: f }) : 0;
  return (
    <div className="grid gap-2 border-t border-border pt-3 sm:grid-cols-[minmax(0,1fr)_7rem_7rem_auto] sm:items-end">
      <div className="min-w-0">
        <p className="font-semibold">Taxa por venda paga</p>
        <p className="text-xs text-muted-foreground">{valid ? `Venda de R$ 68,00: taxa ${brl(example)} · líquido ${brl(6800 - example)}` : 'Valores inválidos'}</p>
        {msg && <p className="text-xs text-muted-foreground">{msg}</p>}
      </div>
      <label className="text-xs">Taxa (%)<Input inputMode="decimal" value={pct} placeholder="0" onChange={e => setPct(e.target.value)} aria-label={`Taxa percentual ${g.name}`} /></label>
      <label className="text-xs">Fixo (R$)<Input inputMode="decimal" value={fixed} placeholder="0,00" onChange={e => setFixed(e.target.value)} aria-label={`Taxa fixa ${g.name}`} /></label>
      <Button disabled={!valid || busy} onClick={async () => {
        setBusy(true); setMsg('');
        try { onSaved(await save({ data: { gateway: g.id, fee: { percent: p, fixedCents: f } } })); setMsg('Taxa salva.'); }
        catch { setMsg('Não foi possível salvar.'); } finally { setBusy(false); }
      }}>Salvar</Button>
    </div>
  );
}

/** Campos de taxa dentro do cartão de cada gateway; todos compartilham uma leitura. */
export function GatewayFeeFields({ gateway }: { gateway: GatewayOption }) {
  const load = useServerFn(getGatewayFees);
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['admin-gateway-fees'], queryFn: () => load() });
  if (q.isError) return <p className="text-xs text-destructive">Não foi possível carregar a taxa.</p>;
  if (!q.data) return <p className="text-xs text-muted-foreground">Carregando taxa…</p>;
  return <FeeRow g={gateway} fee={q.data[gateway.id]} onSaved={f => qc.setQueryData(['admin-gateway-fees'], f)} />;
}
