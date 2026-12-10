import { useEffect, useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { Check, Copy, QrCode, Timer } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { generateGatewayTestPix, GATEWAY_TEST_AMOUNT_CENTS, type GatewayTestResult } from '@/lib/admin-gateway-test.functions';

type GatewayOption = { id: string; name: string; configured: boolean };

export function AdminGatewayPixTest({ gateways, active }: { gateways: GatewayOption[]; active: string | undefined }) {
  const generate = useServerFn(generateGatewayTestPix);
  const [choice, setChoice] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<GatewayTestResult | null>(null);
  const [qrImage, setQrImage] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const selected = gateways.some(g => g.id === choice && g.configured)
    ? choice
    : gateways.find(g => g.id === active && g.configured)?.id ?? gateways.find(g => g.configured)?.id ?? '';
  const amount = (GATEWAY_TEST_AMOUNT_CENTS / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

  useEffect(() => {
    if (!result?.ok || !result.code) { setQrImage(null); return; }
    let alive = true;
    void import('qrcode').then(m => m.toDataURL(result.code!, { margin: 1, width: 320, errorCorrectionLevel: 'M' }))
      .then(url => { if (alive) setQrImage(url); })
      .catch(() => { if (alive) setQrImage(null); });
    return () => { alive = false; };
  }, [result]);

  async function run() {
    if (!selected || busy) return;
    setBusy(true); setResult(null); setCopied(false);
    try { setResult(await generate({ data: { gateway: selected } })); }
    catch { setResult({ ok: false, gateway: selected, gatewayName: gateways.find(g => g.id === selected)?.name ?? selected, elapsedMs: 0, message: 'Não foi possível concluir o teste. Tente novamente.' }); }
    finally { setBusy(false); }
  }

  async function copy(code: string) {
    try { await navigator.clipboard.writeText(code); setCopied(true); }
    catch { setCopied(false); }
  }

  return <Card className="space-y-4 border-2 p-4">
    <div>
      <h2 className="flex items-center gap-2 text-base font-bold"><QrCode className="h-5 w-5 text-primary" />Testar geração de Pix</h2>
      <p className="mt-1 text-xs text-muted-foreground">Cria uma cobrança real de {amount} para diagnóstico. Não troca o gateway ativo, não cria pedido na loja e não marca conversão.</p>
    </div>
    <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
      <select aria-label="Gateway para gerar Pix de teste" className="h-10 min-w-0 rounded-md border bg-background px-3 text-sm" value={selected} onChange={event => { setChoice(event.target.value); setResult(null); setCopied(false); }}>
        {gateways.map(g => <option key={g.id} value={g.id} disabled={!g.configured}>{g.name}{g.configured ? '' : ' · chave não cadastrada'}</option>)}
      </select>
      <Button disabled={!selected || busy} onClick={() => void run()}><Timer className="h-4 w-4" />{busy ? 'Gerando Pix…' : 'Gerar Pix de teste'}</Button>
    </div>
    {busy && <p role="status" className="text-sm text-muted-foreground">Aguarde: o tempo será medido da chamada até a resposta do gateway.</p>}
    {result && <div role="status" className="space-y-3 rounded-lg border p-3 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <b className={result.ok ? 'text-primary' : 'text-destructive'}>{result.gatewayName}: {result.message}</b>
        {!result.ok && result.elapsedMs > 0 && <span className="tabular-nums text-muted-foreground">{(result.elapsedMs / 1000).toFixed(2).replace('.', ',')} s</span>}
      </div>
      {result.ok && result.code && <>
        <div className="grid gap-3 sm:grid-cols-[160px_minmax(0,1fr)] sm:items-start">
          {qrImage && <img src={qrImage} alt="QR Code do Pix de teste" width={160} height={160} className="h-40 w-40 rounded-lg border bg-background p-2" />}
          <div className="min-w-0 space-y-2">
            <p>Valor: <b>{amount}</b></p>
            <p className="break-all text-xs text-muted-foreground">Transação: {result.providerId}</p>
            {result.expiresAt && <p className="text-xs text-muted-foreground">Expira em {new Date(result.expiresAt).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })}</p>}
            <label className="block text-xs font-semibold">Código Pix Copia e Cola
              <textarea aria-label="Código Pix de teste" readOnly value={result.code} className="mt-1 h-24 w-full resize-none rounded-md border bg-background p-2 font-mono text-xs font-normal" />
            </label>
            <Button size="sm" variant="outline" onClick={() => void copy(result.code!)}>{copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}{copied ? 'Código copiado' : 'Copiar código'}</Button>
          </div>
        </div>
        <p className="text-xs text-muted-foreground">Cobrança somente para teste; o pagamento não é necessário.</p>
      </>}
    </div>}
  </Card>;
}
