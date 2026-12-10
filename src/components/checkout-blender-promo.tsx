import { Check, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { addonListPriceCents, addonPriceCents, type CheckoutAddon } from "@/lib/checkout-rules";
import { addonImage } from "@/lib/addon-catalog";

const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const PROMO_ID = "liquidificador-promo" as const;

/** Promoção "leve também": oferece o Liquidificador Mondial Turbo Power pelo preço promocional compartilhado. */
export function CheckoutBlenderPromo({ value, onChange, className = "border-t px-4 py-5" }: { value: CheckoutAddon[]; onChange: (v: CheckoutAddon[]) => void; className?: string }) {
  const added = value.some(item => item.id === PROMO_ID);
  const toggle = () => {
    if (added) onChange(value.filter(item => item.id !== PROMO_ID));
    else onChange([...value, { id: PROMO_ID }]);
    requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: "smooth" }));
  };
  const price = addonPriceCents[PROMO_ID] / 100;
  const listPrice = (addonListPriceCents[PROMO_ID] ?? 0) / 100;
  return (
    <section className={className} aria-label="Leve também o liquidificador">
      <div className="overflow-hidden rounded-xl border-2 border-tt bg-card shadow-[var(--gold-shadow)]">
        <div className="flex items-center gap-3 bg-tt px-3 py-2.5 text-primary-foreground">
          <img src={addonImage[PROMO_ID]} alt="Liquidificador Mondial Turbo Power" className="h-14 w-14 shrink-0 rounded-lg bg-background p-1 object-contain" />
          <div className="min-w-0">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.14em]">Promoção de hoje</p>
            <h2 className="mt-0.5 text-[16px] font-extrabold leading-[1.15]">Leve também o Liquidificador Mondial Turbo Power</h2>
            <p className="mt-1 inline-block rounded-full bg-background px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-tt">no mesmo pedido</p>
          </div>
        </div>
        <div className="px-3 py-3">
          <p className="text-[13px] text-muted-foreground">550W · 2,2L · 3 velocidades + pulsar · Preto · 110V</p>
          <div className="mt-2 flex items-end gap-2">
            <span className="text-[20px] font-extrabold text-tt">{brl(price)}</span>
            {listPrice > price && <span className="pb-0.5 text-[12px] text-muted-foreground line-through">{brl(listPrice)}</span>}
          </div>
          <Button type="button" variant="shop" className="mt-3 w-full" onClick={toggle} aria-pressed={added}>
            {added ? <><Check className="h-4 w-4" />Adicionado ao pedido · toque para remover</> : <><Plus className="h-4 w-4" />Adicionar por {brl(price)}</>}
          </Button>
        </div>
      </div>
    </section>
  );
}
