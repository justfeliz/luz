import { Button } from '@/components/ui/button';
import { checkoutOffers, addonNames, addonPriceCents, type AddonId, type CheckoutAddon } from '@/lib/checkout-rules';
import { addonImage, addonShort } from '@/lib/addon-catalog';

const brl = (cents: number) => (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

export function CheckoutAddons({ value, onChange, standaloneProductId }: { value: CheckoutAddon[]; onChange: (items: CheckoutAddon[]) => void; standaloneProductId?: AddonId }) {
  const offeredIds = checkoutOffers(standaloneProductId);
  const toggle = (id: typeof offeredIds[number], checked: boolean) => onChange(checked ? [...value.filter(item => item.id !== id), { id }] : value.filter(item => item.id !== id));
  if (!offeredIds.length) return null;

  if (offeredIds.length === 1) {
    const id = offeredIds[0];
    const on = value.some(item => item.id === id);
    return <section className="border-t px-4 py-4" aria-label="Oferta adicional">
      <div className={`rounded-xl border-2 p-3 ${on ? 'border-tt bg-tt-pink/60' : 'border-input bg-background'}`}>
        <div className="flex gap-3">
          <img src={addonImage[id]} alt={addonNames[id]} width={88} height={88} loading="lazy" className="h-[88px] w-[88px] shrink-0 rounded-lg bg-muted/40 object-contain" />
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-tt">Oferta adicional</p>
            <h2 className="mt-0.5 text-[15px] font-bold leading-tight">{addonNames[id]}</h2>
            <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">{addonShort[id]}</p>
            <div className="mt-2 flex items-end justify-between gap-2">
              <b className="text-[18px] text-tt">{brl(addonPriceCents[id])}</b>
              <Button type="button" variant={on ? 'outline' : 'shop'} size="sm" role="checkbox" aria-checked={on} aria-label={`${on ? 'Remover' : 'Adicionar'} ${addonNames[id]}`} onClick={() => toggle(id, !on)} className="shrink-0">
                {on ? 'Adicionado ✓' : '+ Adicionar'}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>;
  }

  return <section className="border-t px-4 py-4" aria-label="Adicionais opcionais">
    <div className="flex items-baseline justify-between"><h2 className="text-[16px] font-bold">Complete seu pedido</h2><span className="text-[11px] text-muted-foreground">Arraste →</span></div>
    <div className="-mx-4 mt-2 flex snap-x snap-mandatory gap-2 overflow-x-auto overscroll-x-contain px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" style={{ touchAction: "pan-x pan-y", WebkitOverflowScrolling: "touch" }}>
      {offeredIds.map(id => { const on = value.some(item => item.id === id); return <div key={id} className={`relative w-[136px] shrink-0 snap-start overflow-hidden rounded-lg border ${on ? 'border-tt ring-1 ring-tt' : 'border-input'} bg-background`}>
        <Button variant="unstyled" size="unstyled" type="button" role="checkbox" aria-checked={on} aria-label={`Adicionar ${addonNames[id]}`} onClick={() => toggle(id, !on)} className="block w-full cursor-pointer touch-manipulation text-left">
          <span aria-hidden="true" className={`absolute right-1.5 top-1.5 z-10 flex h-4 w-4 items-center justify-center rounded-sm border text-[10px] ${on ? 'border-tt bg-tt text-primary-foreground' : 'border-input bg-background'}`}>{on ? '✓' : ''}</span>
          <img src={addonImage[id]} alt={addonNames[id]} width={136} height={104} loading="lazy" draggable={false} className="h-[104px] w-full bg-muted/40 object-contain p-1" />
          <span className="block p-2"><b className="line-clamp-2 min-h-8 text-[12px] font-medium leading-tight">{addonNames[id]}</b><span className="mt-1 flex items-baseline gap-1"><b className="text-[14px] text-tt">{brl(addonPriceCents[id])}</b></span><span className={`mt-1.5 block rounded py-1 text-center text-[11px] font-semibold ${on ? 'bg-tt text-primary-foreground' : 'bg-tt-pink/40 text-tt'}`}>{on ? 'Adicionado ✓' : '+ Adicionar'}</span></span>
        </Button>
      </div>; })}
    </div>
  </section>;
}
