import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, ChevronDown, ChevronUp, Truck, ShieldCheck, Ticket, CreditCard, Star, Share2, ShoppingCart, Bookmark, LayoutGrid, Snowflake, Zap, Copy, Store, MessageCircle, X, Minus, Plus, Trash2 } from "lucide-react";
import { SITE_ORIGIN } from "@/lib/site-origin";
import { ORDER_TRACKING_URL } from "@/lib/order-tracking";
import { addonReviews } from "@/lib/addon-reviews";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetDescription, SheetClose } from "@/components/ui/sheet";
import { STORE_NAME, storeAvatar } from "@/lib/store-brand";
import { addonNames, addonPriceCents, addonListPriceCents, treeSizes, treeColors, treeVoltages, treeSizeCents, treeSizeListCents, treeSizeItems, treeOption, standaloneCents, type AddonId } from "@/lib/checkout-rules";
import { readStoreCart, writeStoreCart, addStoreCartItem, setStoreCartQty, removeStoreCartItem, storeCartCount, storeCartSubtotalCents, storeCartCheckout, storeCartMaxQty, type StoreCartItem } from "@/lib/store-cart";
import { treeVariantImage, addonGallery, addonVideos, addonCreatives } from "@/lib/addon-media";
import { addonImage, addonDetails, addonShort, addonIncludes } from "@/lib/addon-catalog";
import { AddonGallery, AddonVideos } from "@/components/addon-media";
import { track, setLeadPage } from "@/lib/lead-tracker";
import { ttEvent } from "@/lib/tiktok-pixel";

const brl = (c: number) => (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

function useCountdown(start = 285) {
  const [s, setS] = useState(start);
  useEffect(() => { const t = setInterval(() => setS((v) => (v <= 0 ? start : v - 1)), 1000); return () => clearInterval(t); }, [start]);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(Math.floor(s / 3600))}:${p(Math.floor((s % 3600) / 60))}:${p(s % 60)}`;
}
function OfferCountdown() { return <div>Termina em {useCountdown()}</div>; }
const Gap = () => <div className="h-2 bg-tt-page" />;

export function ProductPage({ id }: { id: AddonId }) {
  useEffect(() => { track('visitou', { product: addonNames[id] }); setLeadPage(`Produto · ${addonNames[id]}`.slice(0, 80)); ttEvent('ViewContent', { value: addonPriceCents[id] / 100, productOption: `produto:${id}` }); }, [id]);
  const isTree = id === 'arvore-natal-kit';
  const [treeSize, setTreeSize] = useState<typeof treeSizes[number]>('120cm');
  const [treeColor, setTreeColor] = useState<typeof treeColors[number]>('Verde');
  const [treeVoltage, setTreeVoltage] = useState<typeof treeVoltages[number]>('110V');
  const [tab, setTab] = useState(0);
  const [saved, setSaved] = useState(false);
  const [claimed, setClaimed] = useState<string[]>([]);
  const [toast, setToast] = useState("");
  const [descOpen, setDescOpen] = useState(false);
  useEffect(() => { setDescOpen(false); }, [id]);
  const [info, setInfo] = useState<null | { title: string; lines: string[] }>(null);
  const flash = (m: string) => { setToast(m); setTimeout(() => setToast(""), 2000); };
  const navigate = useNavigate();
  const [cart, setCart] = useState<StoreCartItem[]>([]);
  const [cartLoaded, setCartLoaded] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [selectionMode, setSelectionMode] = useState<"cart" | "buy" | null>(null);
  const [openingCheckout, setOpeningCheckout] = useState(false);
  useEffect(() => { setCart(readStoreCart()); setCartLoaded(true); }, []);
  useEffect(() => { if (cartLoaded) writeStoreCart(cart); }, [cart, cartLoaded]);
  const price = isTree ? treeSizeCents[treeSize] : addonPriceCents[id];
  const list = isTree ? treeSizeListCents[treeSize] : addonListPriceCents[id];
  const reviews = addonReviews[id];
  const discount = list ? Math.round((1 - price / list) * 100) : 0;
  const mainImage = isTree ? treeVariantImage(treeSize, treeColor) : addonImage[id];
  const photos = [addonImage[id], ...(addonGallery[id] ?? [])];
  const tabIds = reviews ? ["top", "desc", "reviews", "loja"] : ["top", "desc", "loja"];
  const tabs = reviews ? ["Visão geral", "Descrição", "Avaliações", "Loja"] : ["Visão geral", "Descrição", "Loja"];
  const go = (i: number) => { setTab(i); document.getElementById(tabIds[i] ?? "top")?.scrollIntoView({ behavior: "smooth" }); };
  const url = () => `${SITE_ORIGIN}${window.location.pathname}`;
  const copyLink = async () => { try { await navigator.clipboard.writeText(url()); flash("Link copiado"); } catch { setInfo({ title: "Copiar link", lines: [url()] }); } };
  const share = async () => {
    if (navigator.share && window.self === window.top) { try { await navigator.share({ title: addonNames[id], url: url() }); return; } catch { /* cancelado */ } }
    await copyLink();
  };
  const opcao = id === 'jacket' ? 'produto:jacket · Tam M' : isTree ? treeOption(treeSize, treeColor, treeVoltage) : `produto:${id}`;
  const cartCount = storeCartCount(cart);
  const addToCart = () => { setCart(items => addStoreCartItem(items, { id, option: opcao, qty: 1 })); setSelectionMode(null); flash("Adicionado ao carrinho"); };
  const confirmSelection = async () => {
    if (openingCheckout) return;
    if (selectionMode === "cart") { addToCart(); return; }
    setOpeningCheckout(true);
    try {
      await navigate({ to: "/checkout", search: { opcao, qtd: 1, addons: '', extras: '' } });
      setSelectionMode(null);
    } catch { flash("Não foi possível abrir a compra. Tente novamente."); }
    finally { setOpeningCheckout(false); }
  };
  const finishCart = () => {
    const handoff = storeCartCheckout(cart);
    setCartOpen(false);
    if (handoff) void navigate({ to: "/checkout", search: handoff });
  };
  const choice = (label: string, values: readonly string[], value: string, set: (v: string) => void, extra?: (v: string) => string) => (
    <div className="mt-3">
      <p className="text-[13px] font-semibold">{label}: <span className="font-normal text-muted-foreground">{value}</span></p>
      <div className="mt-1.5 flex flex-wrap gap-2" role="radiogroup" aria-label={label}>
        {values.map(v => <Button variant="unstyled" size="unstyled" key={v} type="button" role="radio" aria-checked={v === value} onClick={() => set(v)} className={`min-h-11 rounded border px-3 py-1.5 text-[13px] ${v === value ? 'border-tt bg-tt/10 font-semibold text-tt' : 'border-border'}`}>{v}{extra ? extra(v) : ''}</Button>)}
      </div>
    </div>
  );
  const infoBtn = "flex w-full items-center justify-between py-3 text-left text-[13px]";
  return (
    <div className="min-h-screen bg-tt-page">
      <div id="top" className="relative mx-auto min-h-screen max-w-[500px] bg-background pb-[calc(88px+env(safe-area-inset-bottom))] text-[14px] sm:max-w-[420px] sm:border-x sm:shadow-sm">
        <header className="sticky top-0 z-30 bg-background">
          <div className="flex h-12 items-center justify-between px-2">
            <Button variant="unstyled" size="unstyled" asChild aria-label="Voltar" className="flex h-11 w-11 items-center justify-center"><Link to="/loja"><ChevronLeft className="h-6 w-6" /></Link></Button>
            <div className="flex">
              <Button variant="unstyled" size="unstyled" asChild className="flex h-11 w-11 items-center justify-center"><a href={ORDER_TRACKING_URL} data-enviou-rastreio="icone" aria-label="Rastrear pedido"><Truck className="h-5 w-5" /></a></Button>
              <Button variant="unstyled" size="unstyled" aria-label="Compartilhar" className="flex h-11 w-11 items-center justify-center" onClick={() => void share()}><Share2 className="h-5 w-5" /></Button>
              <Button variant="unstyled" size="unstyled" aria-label="Carrinho" className="relative flex h-11 w-11 items-center justify-center" onClick={() => setCartOpen(true)}>
                <ShoppingCart className="h-5 w-5" />
                {cartCount > 0 && <span className="absolute -right-1 top-1 rounded-full bg-tt px-1.5 text-[10px] font-bold text-primary-foreground">{cartCount}</span>}
              </Button>
            </div>
          </div>
          <nav className="flex gap-5 overflow-x-auto px-4 text-[15px]">
            {tabs.map((t, i) => <Button variant="unstyled" size="unstyled" key={t} onClick={() => go(i)} className={`shrink-0 border-b-2 py-2 ${tab === i ? "border-foreground font-semibold" : "border-transparent text-muted-foreground"}`}>{t}</Button>)}
            <a href={ORDER_TRACKING_URL} data-enviou-rastreio className="shrink-0 border-b-2 border-transparent py-2 text-muted-foreground">Rastrear pedido</a>
          </nav>
        </header>

        <AddonGallery key={isTree ? mainImage : id} images={[mainImage, ...(addonGallery[id] ?? [])]} alt={addonNames[id]} />

        <div className="bg-price flex items-center justify-between px-4 py-2 text-primary-foreground">
          <div>
            <div className="flex items-center gap-1.5">
              {discount > 0 && <span className="rounded bg-tt px-1 text-[11px] font-semibold">-{discount}%</span>}
              <span className="text-[24px] font-bold leading-none">{brl(price)}</span>
              <Ticket className="h-4 w-4" />
            </div>
            {list && <div className="mt-0.5 text-[11px] line-through opacity-80">{brl(list)}</div>}
          </div>
          <div className="text-right text-[12px] font-semibold"><div className="flex items-center justify-end gap-1">{isTree ? <Snowflake className="h-3.5 w-3.5" /> : <Zap className="h-3.5 w-3.5" />}{isTree ? "Oferta de Natal" : "Oferta especial"}</div><OfferCountdown /></div>
        </div>

        <div className="px-4">
          <Button variant="unstyled" size="unstyled" onClick={() => setInfo({ title: "Pagamento", lines: ["Pagamento por Pix, aprovação imediata", "Pedido enviado após a confirmação do pagamento"] })} className="flex w-full items-center gap-2 py-2.5">
            <CreditCard className="h-4 w-4 text-muted-foreground" /><span>Pagamento por Pix</span><ChevronRight className="h-4 w-4 text-muted-foreground" />
          </Button>
          <Button variant="unstyled" size="unstyled" onClick={() => setInfo({ title: "Benefícios", lines: [...(discount > 0 ? [`Desconto de ${discount}% já aplicado`] : []), "Frete grátis para todo o Brasil", "Pagamento por Pix com aprovação imediata"] })} className="flex w-full items-center gap-2">
            {discount > 0 && <span className="flex items-center gap-1 rounded bg-tt-pink px-2 py-0.5 text-[14px] font-medium text-tt"><Ticket className="h-4 w-4" />Desconto de {discount}%</span>}
            <span className="rounded bg-tt-pink px-2 py-0.5 text-[14px] font-medium text-tt">Frete grátis</span>
            <ChevronRight className="ml-auto h-4 w-4 text-muted-foreground" />
          </Button>
          <div className="mt-2 flex gap-3">
            <h1 className="text-[17px] leading-snug"><span className="mr-1.5 rounded bg-tt-holly px-2 py-0.5 align-middle text-[13px] font-semibold text-primary-foreground">{isTree ? "Natal" : "Novo"}</span>{addonNames[id]}</h1>
            <Button variant="unstyled" size="unstyled" aria-label="Salvar" className="flex h-11 w-11 shrink-0 items-center justify-center" onClick={() => { setSaved(!saved); flash(saved ? "Removido dos salvos" : "Salvo nos favoritos"); }}><Bookmark className={`h-5 w-5 ${saved ? "fill-current" : ""}`} /></Button>
          </div>
          {reviews && <div className="mt-3 flex items-center gap-1"><Star className="h-4 w-4 fill-chart-4 text-chart-4" /><b>{reviews.rating}</b><span className="text-tt-teal">({reviews.total})</span></div>}
          {isTree && <div className="mt-3">
            {choice('Tamanho', treeSizes, treeSize, v => setTreeSize(v as typeof treeSizes[number]), v => ` · ${treeSizeItems[v as typeof treeSizes[number]]} itens`)}
            {choice('Cor', treeColors, treeColor, v => setTreeColor(v as typeof treeColors[number]))}
            {choice('Voltagem do pisca', treeVoltages, treeVoltage, v => setTreeVoltage(v as typeof treeVoltages[number]))}
          </div>}
          <div className="mt-4 flex items-center gap-3 border-b py-2.5">
            <Truck className="h-4 w-4 text-muted-foreground" />
            <div className="flex-1"><span className="rounded bg-tt-green/10 px-1.5 text-[11px] font-semibold text-tt-green">Frete grátis</span><div>Entrega Padrão</div></div>
          </div>
          <div className="flex items-center gap-3 py-3">
            <LayoutGrid className="h-4 w-4 shrink-0 text-muted-foreground" />
            {photos.slice(0, 4).map((src) => <img key={src} src={src} alt="" className="h-10 w-10 rounded object-cover" loading="lazy" />)}
            <span className="flex-1 text-muted-foreground">{photos.length} fotos</span>
          </div>
        </div>

        <Gap />
        <section className="px-4 py-3">
          <Button variant="unstyled" size="unstyled" onClick={() => setInfo({ title: "Proteção do cliente", lines: ["Devolução gratuita em até 7 dias", "Reembolso se o item chegar danificado ou não chegar", "Pagamento seguro e criptografado", "Cupom de compensação se o pedido atrasar"] })} className="flex w-full items-center gap-2 font-semibold text-tt-gold"><ShieldCheck className="h-4 w-4 fill-current text-tt-gold" />Proteção do cliente<ChevronRight className="ml-auto h-4 w-4 text-muted-foreground" /></Button>
          <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-[13px] text-muted-foreground">
            <span>Devolução gratuita</span><span>Reembolso se algo der errado</span>
            <span>Pagamento seguro</span><span>Cupom se o pedido atrasar</span>
          </div>
        </section>

        {isTree && <><Gap />
        <section className="px-4 py-3">
          <h2 className="mb-3 font-semibold">Ofertas</h2>
          <div className="flex gap-2 overflow-x-auto">
            {([["Cupom de frete grátis", "Sem gasto mínimo"], ["Até 10% OFF", "Em produtos selecionados"]] as const).map(([a, b]) => (
              <div key={a} className="flex min-w-[230px] items-center justify-between rounded-lg border border-tt/30 bg-tt-pink px-3 py-2">
                <div><div className="font-semibold text-tt">{a}</div><div className="text-[12px] text-muted-foreground">{b}</div></div>
                <Button variant="unstyled" size="unstyled" disabled={claimed.includes(a)} onClick={() => { setClaimed([...claimed, a]); flash("Cupom resgatado"); }} className="min-h-9 rounded bg-tt px-3 py-2 text-[12px] font-semibold text-primary-foreground disabled:opacity-50">{claimed.includes(a) ? "Resgatado" : "Resgatar"}</Button>
              </div>
            ))}
          </div>
        </section></>}

        {addonVideos[id] && <><Gap /><AddonVideos videos={addonVideos[id]} /></>}

        <Gap />
        <section id="desc" className="scroll-mt-24 px-4 py-3">
          <h2 className="mb-2 font-semibold">Descrição</h2>
          <div className={descOpen ? "" : "line-clamp-6"}>
            <p className="mb-3 leading-relaxed">{addonShort[id]}</p>
            <p className="mb-1 font-semibold">Destaques:</p>
            <ul className="list-disc space-y-1 pl-5 leading-relaxed">{addonDetails[id].map(l => <li key={l}>{l}</li>)}</ul>
            <p className="mb-1 mt-3 font-semibold">Você recebe:</p>
            <ul className="list-disc space-y-1 pl-5">
              {addonIncludes[id]?.map(item => <li key={item}>{item}</li>) ?? <li>1 {addonNames[id]}{isTree ? ` (${treeSize} · ${treeColor} · ${treeVoltage})` : ""}</li>}
              <li>Frete grátis para todo o Brasil</li>
            </ul>
          </div>
          <Button variant="unstyled" size="unstyled" aria-expanded={descOpen} onClick={() => setDescOpen(v => !v)} className="mt-2 flex items-center gap-1 text-[13px] font-semibold text-tt">
            {descOpen ? <>Ler menos <ChevronUp className="h-4 w-4" /></> : <>Ler mais <ChevronDown className="h-4 w-4" /></>}
          </Button>
        </section>

        {reviews && <><Gap />
        <section id="reviews" className="scroll-mt-24 px-4 py-3">
          <h2 className="font-semibold">Avaliações dos Clientes ({reviews.total})</h2>
          <div className="mt-1 flex items-center gap-1"><b>{reviews.rating}</b>/5 {[...Array(5)].map((_, i) => <Star key={i} className="h-3.5 w-3.5 fill-chart-4 text-chart-4" />)}</div>
          {reviews.list.map(r => (
            <div key={r.n} className="mt-4 border-t pt-4">
              <div className="flex items-center gap-2">{r.photo ? <img src={r.photo} alt={r.n} loading="lazy" className="h-6 w-6 shrink-0 rounded-full object-cover" /> : <span className="flex h-6 w-6 items-center justify-center rounded-full bg-muted text-[11px]">{r.n[0]}</span>}<span className="text-[13px]">{r.n}</span></div>
              {r.item && <div className="mt-1 text-[12px] text-muted-foreground">Item: {r.item}</div>}
              <p className="mt-1">{r.t}</p>
              {r.image && <img src={r.image} alt={`Foto enviada por ${r.n}`} loading="lazy" decoding="async" className="mt-2 h-40 w-32 rounded object-cover" />}
            </div>
          ))}
        </section></>}

        <Gap />
        <section className="space-y-2 px-4 py-3">
          {(addonCreatives[id] ?? photos).map((src, i) => <img key={src} src={src} alt={`${addonNames[id]} — imagem ${i + 1}`} loading="lazy" decoding="async" className="w-full rounded bg-muted/40 object-contain" />)}
        </section>

        <Gap />
        <section className="px-4 py-3">
          <div className="flex items-center gap-3">
            <img src={storeAvatar} alt={STORE_NAME} className="h-12 w-12 shrink-0 rounded-full object-cover" />
            <div className="flex-1 font-semibold">{STORE_NAME}</div>
            <Button variant="unstyled" size="unstyled" asChild className="rounded border px-4 py-2 text-[13px] font-semibold"><Link to="/loja">Visitar</Link></Button>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Button variant="unstyled" size="unstyled" onClick={() => void share()} className="flex h-11 items-center justify-center gap-2 rounded-full bg-tt text-[13px] font-semibold text-primary-foreground"><Share2 className="h-4 w-4" />Compartilhar</Button>
            <Button variant="unstyled" size="unstyled" onClick={() => void copyLink()} className="flex h-11 items-center justify-center gap-2 rounded-full border text-[13px] font-semibold"><Copy className="h-4 w-4" />Copiar link</Button>
          </div>
        </section>

        <Gap />
        <footer id="loja" className="scroll-mt-24 px-4 py-3">
          <div className="divide-y border-t">
            {([
              ["Fale conosco", ["Atendimento pelo chat: seg a sex, 9h às 18h", "Respondemos em até 24 horas"]],
              ["Política de Devolução e Reembolso", ["Devolução gratuita em até 7 dias após o recebimento", "Reembolso integral se o item chegar danificado ou não chegar", "O produto deve estar na embalagem original"]],
              ["Termos e Condições", ["Pedidos são processados após a confirmação do pagamento", "Prazos de entrega variam conforme o CEP do comprador"]],
            ] as const).map(([l, lines]) => (
              <Button variant="unstyled" size="unstyled" key={l} onClick={() => setInfo({ title: l, lines: [...lines] })} className={infoBtn}><span>{l}</span><ChevronRight className="h-4 w-4 text-muted-foreground" /></Button>
            ))}
            <a href={ORDER_TRACKING_URL} data-enviou-rastreio className={infoBtn}>Rastrear pedido</a>
          </div>
          <p className="mt-4 text-center text-[11px] text-muted-foreground"><Link to="/privacidade" className="mb-2 block underline">Política de Privacidade</Link>© 2026 {STORE_NAME}</p>
        </footer>

        <div role="region" aria-label="Compra rápida" className="fixed bottom-0 left-1/2 z-30 grid w-full max-w-[500px] -translate-x-1/2 grid-cols-[36px_36px_minmax(0,0.95fr)_minmax(0,1.15fr)] items-center gap-2 border-t bg-background px-3 pb-[max(8px,env(safe-area-inset-bottom))] pt-2 shadow-checkout sm:max-w-[420px] sm:border-x">
          <Button variant="unstyled" size="unstyled" asChild className="flex h-12 flex-col items-center justify-center text-[10px] font-semibold"><Link to="/loja"><Store className="h-5 w-5" />Loja</Link></Button>
          <Button variant="unstyled" size="unstyled" onClick={() => setInfo({ title: "Chat com a loja", lines: ["Olá! Como podemos ajudar?", "Atendimento: seg a sex, 9h às 18h"] })} className="flex h-12 flex-col items-center justify-center text-[10px] font-semibold"><MessageCircle className="h-5 w-5" />Chat</Button>
          <Button variant="unstyled" size="unstyled" onClick={() => setSelectionMode("cart")} className="h-12 min-w-0 rounded-full bg-muted text-[13px] font-semibold leading-tight">Adicionar<br />ao carrinho</Button>
          <Button variant="unstyled" size="unstyled" onClick={() => setSelectionMode("buy")} className="flex h-12 min-w-0 flex-col items-center justify-center rounded-full bg-tt text-[15px] font-semibold leading-tight text-primary-foreground">
            Comprar agora<span className="text-[11px] font-normal">Frete grátis</span>
          </Button>
        </div>

        <Sheet open={selectionMode !== null} onOpenChange={open => { if (!open && !openingCheckout) setSelectionMode(null); }}>
          <SheetContent side="bottom" className="mx-auto flex max-h-[calc(100dvh-12px)] w-full max-w-[500px]! flex-col gap-0 overflow-hidden rounded-t-2xl p-0 sm:max-w-[420px]! motion-reduce:animate-none [&>button]:hidden">
            <header className="grid shrink-0 grid-cols-[80px_minmax(0,1fr)_40px] items-start gap-3 border-b p-4">
              <img src={mainImage} alt={addonNames[id]} className="h-20 w-20 rounded object-contain" />
              <div className="min-w-0">
                <div className="text-[20px] font-bold text-tt">{brl(price)}</div>
                {list && <div className="text-[12px] text-muted-foreground line-through">{brl(list)}</div>}
                <SheetTitle className="mt-1 text-[13px] leading-snug">{addonNames[id]}</SheetTitle>
                <SheetDescription className="sr-only">Confirme o produto antes de {selectionMode === "cart" ? "adicionar ao carrinho" : "comprar"}.</SheetDescription>
              </div>
              <SheetClose asChild><Button variant="unstyled" size="unstyled" disabled={openingCheckout} aria-label="Fechar escolhas" className="grid h-10 w-10 place-items-center"><X className="h-5 w-5" /></Button></SheetClose>
            </header>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-4">
              {isTree ? <>
                {choice('Tamanho', treeSizes, treeSize, v => setTreeSize(v as typeof treeSizes[number]), v => ` · ${treeSizeItems[v as typeof treeSizes[number]]} itens`)}
                {choice('Cor', treeColors, treeColor, v => setTreeColor(v as typeof treeColors[number]))}
                {choice('Voltagem do pisca', treeVoltages, treeVoltage, v => setTreeVoltage(v as typeof treeVoltages[number]))}
              </> : <p className="mt-4 text-[13px]">{addonShort[id]}</p>}
              <div className="mt-4 flex items-center gap-2 text-[13px]"><Truck className="h-4 w-4 text-tt-green" />Frete grátis</div>
            </div>
            <footer className="shrink-0 border-t px-4 pb-[max(12px,env(safe-area-inset-bottom))] pt-3">
              <Button variant="shop" disabled={openingCheckout || !cartLoaded} className="h-12 w-full rounded-full font-semibold" onClick={() => void confirmSelection()}>{openingCheckout ? "Abrindo compra…" : selectionMode === "cart" ? "Adicionar ao carrinho" : "Comprar agora"}</Button>
            </footer>
          </SheetContent>
        </Sheet>

        {cartOpen && (
          <div className="fixed inset-0 z-40 flex items-end justify-center bg-foreground/50" onClick={() => setCartOpen(false)}>
            <section role="dialog" aria-modal="true" aria-label="Carrinho" className="flex max-h-[calc(100dvh-12px)] w-full max-w-[500px] flex-col overflow-hidden rounded-t-2xl bg-background sm:max-w-[420px]" onClick={(e) => e.stopPropagation()}>
              <header className="grid shrink-0 grid-cols-[minmax(0,1fr)_40px] items-center border-b px-4 py-3">
                <h2 className="text-[17px] font-bold">Carrinho ({cartCount})</h2>
                <Button variant="unstyled" size="unstyled" aria-label="Fechar carrinho" className="grid h-10 w-10 place-items-center" onClick={() => setCartOpen(false)}><X className="h-5 w-5" /></Button>
              </header>
              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4">
                {cart.length === 0 ? (
                  <div className="py-12 text-center">
                    <ShoppingCart className="mx-auto mb-3 h-10 w-10 text-muted-foreground" />
                    <p className="text-[14px]">Seu carrinho está vazio</p>
                    <Button variant="unstyled" size="unstyled" asChild className="mt-4 inline-flex h-11 items-center justify-center rounded-full bg-tt px-5 text-[14px] font-semibold text-primary-foreground"><Link to="/loja">Ver a Loja</Link></Button>
                  </div>
                ) : cart.map((item) => (
                  <div key={item.option} className="flex gap-3 border-b py-4 last:border-b-0">
                    <img src={addonImage[item.id]} alt="" className="h-20 w-20 shrink-0 rounded object-contain" loading="lazy" />
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 text-[13px] font-semibold leading-snug">{addonNames[item.id]}</p>
                      {item.id === 'arvore-natal-kit' && <p className="mt-0.5 text-[12px] text-muted-foreground">{item.option.split(" · ").slice(1).join(" · ")}</p>}
                      <b className="mt-1 block text-[14px] text-tt">{brl(standaloneCents(item.id, item.option))}</b>
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <Button variant="unstyled" size="unstyled" className="text-[12px] font-semibold text-muted-foreground underline" onClick={() => setCart(items => removeStoreCartItem(items, item.option))}>Remover</Button>
                        <div className="flex items-center border">
                          <Button variant="unstyled" size="unstyled" aria-label={item.qty === 1 ? "Remover item do carrinho" : "Diminuir quantidade no carrinho"} className="grid h-8 w-8 place-items-center" onClick={() => setCart(items => setStoreCartQty(items, item.option, item.qty - 1))}>{item.qty === 1 ? <Trash2 className="h-4 w-4" /> : <Minus className="h-4 w-4" />}</Button>
                          <span className="w-8 border-x text-center text-[13px] leading-8">{item.qty}</span>
                          <Button variant="unstyled" size="unstyled" aria-label="Aumentar quantidade no carrinho" disabled={item.qty >= storeCartMaxQty(cart, item.option)} className="grid h-8 w-8 place-items-center" onClick={() => setCart(items => setStoreCartQty(items, item.option, item.qty + 1))}><Plus className="h-4 w-4" /></Button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              {cart.length > 0 && (
                <footer className="shrink-0 border-t px-4 pb-[max(12px,env(safe-area-inset-bottom))] pt-3">
                  <div className="mb-2 flex items-center justify-between text-[15px] font-bold"><span>Subtotal</span><span className="text-tt">{brl(storeCartSubtotalCents(cart))}</span></div>
                  <Button variant="shop" className="h-12 w-full rounded-full text-[15px] font-bold" onClick={finishCart}>Finalizar compra</Button>
                </footer>
              )}
            </section>
          </div>
        )}

        {info && (
          <div className="fixed inset-0 z-40 flex items-end justify-center bg-foreground/50" onClick={() => setInfo(null)}>
            <div className="w-full max-w-[500px] rounded-t-2xl bg-background p-4 sm:max-w-[420px]" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center justify-between"><h3 className="font-semibold">{info.title}</h3><Button variant="unstyled" size="unstyled" aria-label="Fechar" onClick={() => setInfo(null)}><X className="h-5 w-5" /></Button></div>
              <ul className="mt-3 space-y-2">{info.lines.map((l) => <li key={l} className="border-b pb-2">{l}</li>)}</ul>
            </div>
          </div>
        )}
        {toast && <div className="fixed left-1/2 top-1/2 z-50 -translate-x-1/2 -translate-y-1/2 rounded-lg bg-foreground/80 px-4 py-2 text-background">{toast}</div>}
      </div>
    </div>
  );
}
