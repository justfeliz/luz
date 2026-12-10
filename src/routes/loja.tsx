import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { STORE_NAME, storeAvatar } from "@/lib/store-brand";
import { storeProductIds, addonNames, addonPriceCents, addonListPriceCents } from "@/lib/checkout-rules";
import { addonImage, addonShort } from "@/lib/addon-catalog";
import { StoreLoading } from "@/components/store-loading";

export const Route = createFileRoute("/loja")({
  head: () => ({
    meta: [
      { title: `${STORE_NAME} — Perfil da loja` },
      { name: "description", content: "Lanterna Ultra Brilho 58.000 lumens com LED Cree T6, 2 baterias 18650 e carregadores. Frete grátis e pagamento por Pix." },
      { property: "og:title", content: `${STORE_NAME} — Perfil da loja` },
      { property: "og:description", content: "Lanterna Ultra Brilho 58.000 lumens com LED Cree T6, 2 baterias 18650 e carregadores. Frete grátis e pagamento por Pix." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: StoreProfile,
  pendingComponent: StoreLoading,
  pendingMs: 0,
  pendingMinMs: 0,
});

const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

function StoreProfile() {
  return (
    <div className="min-h-screen bg-tt-page">
      <div className="mx-auto min-h-screen max-w-[500px] bg-background pb-10 sm:max-w-[420px]">
        <div className="bg-foreground px-3 pb-16 pt-3">
          <Button variant="ghost" size="icon" asChild aria-label="Voltar" className="text-background hover:bg-transparent hover:text-background"><Link to="/"><ChevronLeft className="h-7 w-7" /></Link></Button>
        </div>
        <section className="-mt-14 mx-3 rounded-xl bg-background p-4 shadow-lg">
          <div className="flex items-center gap-3">
            <img src={storeAvatar} alt={STORE_NAME} width={64} height={64} className="h-16 w-16 shrink-0 rounded-full border object-cover" />
            <div className="min-w-0 flex-1"><h1 className="line-clamp-2 text-[16px] leading-tight font-semibold">{STORE_NAME}</h1><p className="text-[13px]">Loja oficial · Envio para todo o Brasil</p></div>
            <div className="flex flex-col gap-1.5">
              <Button variant="shop" size="sm" className="h-8 rounded-full px-5 font-bold">Seguir</Button>
              <Button variant="outline" size="sm" className="h-8 rounded-full px-3 font-semibold">Mensagem</Button>
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between gap-2 rounded-lg border bg-muted/40 p-2.5">
            <p className="text-[12px] leading-snug"><b className="text-[13px]">Frete grátis</b> em todos os produtos<br /><span className="text-muted-foreground">Pagamento por Pix</span></p>
          </div>
        </section>
        <nav className="mt-4 grid grid-cols-3 border-b text-center text-[15px]">
          <Link to="/" className="py-3 text-muted-foreground">Página inicial</Link>
          <span className="border-b-2 border-foreground py-3 font-bold">Produtos</span>
          <span className="py-3 text-muted-foreground">Categorias</span>
        </nav>
        <div className="flex gap-4 px-3 py-3 text-[14px]"><b>Recomendado</b><span className="text-muted-foreground">Mais vendidos</span><span className="text-muted-foreground">Lançamentos</span></div>
        <ul className="space-y-4 px-3">
          {storeProductIds.map(id => (
            <li key={id} className="flex gap-3">
              <Link to="/produto/$id" params={{ id }} className="shrink-0"><img src={addonImage[id]} alt={addonNames[id]} loading="lazy" decoding="async" className="h-32 w-32 rounded-lg bg-muted object-contain" /></Link>
              <div className="flex min-w-0 flex-1 flex-col">
                <Link to="/produto/$id" params={{ id }} className="line-clamp-2 text-[14px] leading-snug">{addonNames[id]}</Link>
                <span className="mt-1 w-fit rounded bg-muted px-1 text-[11px] font-semibold text-tt">Frete grátis</span>
                <span className="mt-1 text-[12px] leading-snug text-muted-foreground">{addonShort[id]}</span>
                <div className="mt-auto flex items-end justify-between gap-2">
                  <div><b className="block text-[18px] text-tt">{brl(addonPriceCents[id] / 100)}</b>{typeof addonListPriceCents[id] === 'number' && <s className="text-[12px] text-muted-foreground">{brl(Number(addonListPriceCents[id]) / 100)}</s>}</div>
                  <Button variant="shop" size="sm" asChild className="h-8 px-3 font-bold"><Link to="/produto/$id" params={{ id }}>Comprar</Link></Button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
