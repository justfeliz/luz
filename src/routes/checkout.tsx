import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { track, setLeadPage } from "@/lib/lead-tracker";
import { ttEvent, ttIdentify } from "@/lib/tiktok-pixel";
import { z } from "zod";
import {
  ArrowLeft,
  ChevronDown,
  ChevronRight,
  MapPin,
  Minus,
  Plus,
  ShieldCheck,
  Ticket,
  Trash2,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { StoreLoading } from "@/components/store-loading";
import { CheckoutAddress, type CheckoutDetails } from "@/components/checkout-address";
import { CheckoutAddons } from '@/components/checkout-addons';
import { CheckoutBlenderPromo } from '@/components/checkout-blender-promo';
import { addonNames, addonPriceCents, addonsCents, addonsSchema, totalCents, extraHelmetsCents, extraHelmetsSchema, helmetSizes, type CheckoutAddon, type ExtraHelmet } from '@/lib/checkout-rules';

function PixIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M5.283 18.36a3.505 3.505 0 0 0 2.493-1.032l3.6-3.6a.684.684 0 0 1 .946 0l3.613 3.613a3.504 3.504 0 0 0 2.493 1.032h.71l-4.56 4.56a3.647 3.647 0 0 1-5.156 0L4.85 18.36ZM18.428 5.627a3.505 3.505 0 0 0-2.493 1.032l-3.613 3.614a.67.67 0 0 1-.946 0l-3.6-3.6A3.505 3.505 0 0 0 5.283 5.64h-.434l4.573-4.572a3.646 3.646 0 0 1 5.156 0l4.559 4.559ZM1.068 9.422 3.79 6.699h1.492a2.483 2.483 0 0 1 1.744.722l3.6 3.6a1.73 1.73 0 0 0 2.443 0l3.614-3.613a2.482 2.482 0 0 1 1.744-.723h1.767l2.737 2.737a3.646 3.646 0 0 1 0 5.156l-2.736 2.736h-1.768a2.482 2.482 0 0 1-1.744-.722l-3.613-3.613a1.77 1.77 0 0 0-2.444 0l-3.6 3.6a2.483 2.483 0 0 1-1.744.722H3.791l-2.723-2.723a3.646 3.646 0 0 1 0-5.156" />
    </svg>
  );
}

function CardIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 20" aria-hidden="true" className={className}>
      <rect width="28" height="20" rx="3.5" fill="currentColor" opacity="0.16" />
      <rect x="2.4" y="2.4" width="23.2" height="15.2" rx="2.2" fill="none" stroke="currentColor" strokeWidth="1.7" />
      <rect x="2.4" y="5.6" width="23.2" height="3.4" fill="currentColor" />
      <rect x="5" y="12.6" width="7.5" height="2.2" rx="1.1" fill="currentColor" opacity="0.55" />
    </svg>
  );
}

import { addonImage } from "@/lib/addon-catalog";
import { orderProduct } from "@/lib/order-product";
import { jacketSizes } from "@/lib/checkout-rules";
import { productImage, helmetImageFor } from "@/lib/product-images";
const loadPixPayment = () => import("@/components/pix-payment");
const PixPayment = lazy(() => loadPixPayment().then(m => ({ default: m.PixPayment })));
import { unitPrice, oldPrice, coupon, shipping, shippingDiscount, shippingExpress, shippingOptions, shippingPrice, type ShippingChoice } from "@/lib/checkout-rules";
const brl = (value: number) =>
  value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const checkoutSearch = z.object({
  opcao: z.string().catch("Capacete"),
  qtd: z.coerce.number().int().min(1).max(10).catch(1),
  addons: z.string().catch(""),
  extras: z.string().catch(""),
});

/** Modelos extras vindos da vitrine (?extras=[{model,size,qty}]). Inválidos são ignorados. */
const parseExtrasParam = (raw: string): ExtraHelmet[] => {
  if (!raw) return [];
  try {
    const parsed = extraHelmetsSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : [];
  } catch {
    return [];
  }
};

/** Adicionais pré-marcados via URL (?addons=id1,id2). Jaqueta não entra: exige tamanho, escolhido no checkout. */
const parseAddonsParam = (raw: string): CheckoutAddon[] => {
  const ids = raw.split(",").map(s => s.trim()).filter(Boolean);
  const unique = [...new Set(ids)];
  const parsed = addonsSchema.safeParse(unique.map(id => ({ id })));
  return parsed.success ? parsed.data : [];
};

export const Route = createFileRoute("/checkout")({
  validateSearch: (search) => checkoutSearch.parse(search),
  head: () => ({
    meta: [
      { title: "Revisar compra | Luzevela" },
      { name: "description", content: "Resumo de compra e pagamento Pix da Luzevela." },
      { property: "og:title", content: "Revisar compra | Luzevela" },
      { property: "og:description", content: "Confira produto, entrega e pagamento Pix." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CheckoutPage,
  pendingComponent: StoreLoading,
  pendingMs: 0,
  pendingMinMs: 0,
});

function CheckoutPage() {
  const navigate = useNavigate();
  const { opcao: searchOption, qtd: initialQty, addons: addonsParam, extras: extrasParam } = Route.useSearch();
  const [jacketSize, setJacketSize] = useState("M");
  // Capacete principal: o tamanho pode ser trocado aqui no checkout, na primeira parte.
  const sizeMatch = searchOption.match(/ · (110V|220V)$/);
  const isHelmet = !searchOption.startsWith("produto:") && searchOption !== "Capacete";
  const baseModel = isHelmet && sizeMatch ? searchOption.slice(0, sizeMatch.index) : searchOption;
  const [mainSize, setMainSize] = useState<string>(sizeMatch?.[1] ?? "110V");
  const opcao = searchOption.startsWith("produto:jacket") ? `produto:jacket · Tam ${jacketSize}` : isHelmet ? `${baseModel} · ${mainSize}` : searchOption;
  const product = orderProduct(opcao);
  useEffect(() => { track("checkout", { product: product.name }); }, [opcao]); // eslint-disable-line react-hooks/exhaustive-deps
  const [qty, setQty] = useState(initialQty);
  const [payment, setPayment] = useState<"card" | "pix">("pix");
  const [finished, setFinished] = useState(false);
  const [details, setDetails] = useState<CheckoutDetails | null>(null);
  const [addressDraft, setAddressDraft] = useState<CheckoutDetails | null>(null);
  const [addressOpen, setAddressOpen] = useState(false);
  // Warm the payment screen while the buyer fills the address, not on the storefront.
  useEffect(() => { if (addressOpen) void loadPixPayment().catch(() => {}); }, [addressOpen]);
  useEffect(() => { setLeadPage(addressOpen ? "Checkout · Preenchendo endereço" : "Checkout · Resumo do pedido"); }, [addressOpen]);
  const [noteOpen, setNoteOpen] = useState(false);
  const [note, setNote] = useState("");
  const [couponOpen, setCouponOpen] = useState(false);
  const [pixNotice, setPixNotice] = useState(false);
  const [ship, setShip] = useState<ShippingChoice>("padrao");
  const [addons, setAddons] = useState<CheckoutAddon[]>(() => parseAddonsParam(addonsParam));

  const [extras, setExtras] = useState<ExtraHelmet[]>(() => parseExtrasParam(extrasParam));
  const extraList = product.id ? [] : extras;
  const setExtraQty = (i: number, q: number) => setExtras(v => q < 1 ? v.filter((_, j) => j !== i) : v.map((x, j) => (j === i ? { ...x, qty: Math.min(10, q) } : x)));
  // Excluir o produto principal: se houver outros itens, o primeiro vira o principal; senão volta para a loja.
  const removePrimary = () => {
    if (extraList.length > 0) {
      const first = extraList[0];
      if (!first) return;
      const rest = extraList.slice(1);
      // A navegação com replace não remonta a página: atualiza os estados para o item promovido não duplicar.
      setExtras(rest);
      setQty(first.qty);
      setMainSize(first.size);
      void navigate({
        to: "/checkout",
        replace: true,
        search: { opcao: `${first.model} · ${first.size}`, qtd: first.qty, addons: addonsParam, extras: rest.length ? JSON.stringify(rest) : "" },
      });
    } else {
      void navigate({ to: "/" });
    }
  };
  const items = qty + extraList.reduce((n, x) => n + x.qty, 0);
  // Mantém o carrinho da loja igual ao que o cliente ajustou aqui (tamanho, quantidade, modelos), para voltar e continuar comprando sem perder nada.
  useEffect(() => {
    if (!isHelmet || !sizeMatch) return;
    const merged: Array<{ model: string; size: string; qty: number }> = [];
    for (const it of [{ model: baseModel, size: mainSize, qty }, ...extras]) {
      const found = merged.find((m) => m.model === it.model && m.size === it.size);
      if (found) found.qty += it.qty; else merged.push({ model: it.model, size: it.size, qty: it.qty });
    }
    try { localStorage.setItem("tribomare_cart", JSON.stringify(merged)); } catch { /* ignora */ }
  }, [isHelmet, baseModel, mainSize, qty, extras]); // eslint-disable-line react-hooks/exhaustive-deps
  const subtotal = product.price * qty;
  const total = totalCents(qty, ship, addons, opcao, extraList) / 100;
  const productSaving = Math.max(0, product.listPrice * qty - subtotal);
  const saving = productSaving + shippingDiscount;
  const checkoutStarted = useRef(false);
  const startCheckout = () => {
    if (checkoutStarted.current) return;
    checkoutStarted.current = true;
    ttEvent("InitiateCheckout", { value: total, quantity: items, productOption: opcao });
  };
  // InitiateCheckout (TikTok) só conta quando o cliente começa a preencher o endereço;
  // a abertura do checkout já é marcada no funil de visitantes pelo track("checkout") acima.

  if (finished && details) return <Suspense fallback={<StoreLoading />}><PixPayment option={opcao} quantity={qty} shipping={ship} addons={addons} extraHelmets={extraList} details={details} onClose={() => setFinished(false)} /></Suspense>;

  if (addressOpen) return <CheckoutAddress initial={addressDraft ?? details} onClose={draft => { setAddressDraft(draft); setDetails(null); setAddressOpen(false); }} onSave={value => {startCheckout(); setAddressDraft(value); setDetails(value); setAddressOpen(false); setFinished(true); track("endereco", { name: value.customer.name, phone: value.customer.phone, email: value.customer.email }); ttIdentify(value.customer);}} />;

  return (
    <main className="min-h-screen bg-tt-page pb-36 text-foreground">
      <div className="mx-auto min-h-screen max-w-[540px] bg-background shadow-sm sm:max-w-[420px] sm:border-x">
        <header className="sticky top-0 z-20 border-b bg-background">
          <div className="relative flex h-14 items-center justify-center px-4">
            <Button asChild variant="ghost" size="icon" className="absolute left-2" aria-label="Voltar ao produto">
              <Link to="/"><ArrowLeft className="h-6 w-6" /></Link>
            </Button>
            <div className="flex items-center gap-2 text-[16px] font-semibold">
              <ShieldCheck className="h-5 w-5 text-tt-gold" />
              Segurança da compra
            </div>
          </div>
          <div className="flex h-1 overflow-hidden" aria-hidden="true">
            <span className="flex-1 bg-tt" /><span className="flex-1 bg-background" />
            <span className="flex-1 bg-tt-teal" /><span className="flex-1 bg-background" />
            <span className="flex-1 bg-tt" /><span className="flex-1 bg-background" />
            <span className="flex-1 bg-tt-teal" />
          </div>
        </header>

        <Button onClick={() => { startCheckout(); setAddressOpen(true); }} variant="unstyled" size="unstyled" className="flex w-full items-center gap-2 border-b px-4 py-3 text-left text-[13px] font-medium text-muted-foreground">
          <MapPin className="h-4 w-4 shrink-0" />
          <span className="min-w-0 flex-1">{details ? <><b className="block text-foreground">{details.defaultAddress ? "Padrão · " : ""}{details.customer.name} · {details.customer.phone}</b><span className="block text-[12px]">{details.address.street}, {details.address.number} · {details.address.city}/{details.address.state} · CEP {details.address.zipcode}</span></> : "Informe o endereço para calcular a entrega"}</span>
          <ChevronRight className="h-4 w-4" />
        </Button>

        <section className="px-4 py-5">
          <div className="flex items-center justify-between">
            <h1 className="text-[18px] font-bold">Seu pedido</h1>
            <Button onClick={() => setNoteOpen(true)} variant="unstyled" size="unstyled" className="flex items-center gap-1 text-[13px] font-semibold text-muted-foreground">
              {note ? "Editar nota" : "Adicionar nota"} <ChevronRight className="h-4 w-4" />
            </Button>
          </div>

          <div className="mt-5 flex gap-4">
            <img src={product.id ? addonImage[product.id] : helmetImageFor(opcao) ?? productImage} alt={opcao} className="h-24 w-24 shrink-0 object-contain min-[400px]:h-32 min-[400px]:w-32" />
            <div className="min-w-0 flex-1">
              <p className="line-clamp-2 text-[16px] font-semibold leading-snug">{product.name}</p>
              <p className="mt-1 text-[13px] text-muted-foreground">{product.id ? (product.id === "jacket" ? `Tam ${jacketSize}` : product.id === "arvore-natal-kit" ? opcao.split(" · ").slice(1).join(" · ") : "") : opcao}</p>
              {product.id === "jacket" && <label className="mt-2 block text-sm">Tamanho<select aria-label="Tamanho da jaqueta" className="ml-2 border bg-background p-2" value={jacketSize} onChange={e => setJacketSize(e.target.value)}>{jacketSizes.map(size => <option key={size}>{size}</option>)}</select></label>}
              {isHelmet && (
                <div className="mt-2">
                  <p className="text-[13px] font-semibold">Numeração</p>
                  <div className="mt-1.5 flex flex-wrap gap-2" role="radiogroup" aria-label="Voltagem da Air Fryer">
                    {helmetSizes.map(s => (
                      <button key={s} type="button" role="radio" aria-checked={mainSize === s} onClick={() => setMainSize(s)}
                        className={`h-9 min-w-11 rounded-md border-2 px-2.5 text-sm font-semibold ${mainSize === s ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background"}`}>{s}</button>
                    ))}
                  </div>
                </div>
              )}
              <span className="mt-2 inline-block rounded bg-tt-gold/10 px-1.5 py-0.5 text-[11px] font-semibold text-tt-gold">Devolução gratuita</span>
              <div className="mt-2 flex flex-wrap items-end justify-between gap-2">
                <div>
                  <div className="font-bold text-tt">{brl(product.price)}</div>
                  {product.listPrice > product.price && <div className="text-[12px] text-muted-foreground line-through">{brl(product.listPrice)}</div>}
                </div>
                <div className="flex h-9 items-center bg-muted">
                  <Button type="button" variant="ghost" size="icon" className="h-9 w-9 rounded-none" onClick={() => (qty === 1 ? removePrimary() : setQty((value) => value - 1))} aria-label={qty === 1 ? "Remover produto" : "Diminuir quantidade"}>{qty === 1 ? <Trash2 className="h-4 w-4" /> : <Minus className="h-4 w-4" />}</Button>
                  <span className="w-9 border-x bg-background text-center leading-9">{qty}</span>
                  <Button type="button" variant="ghost" size="icon" className="h-9 w-9 rounded-none" disabled={qty === 10} onClick={() => setQty((value) => Math.min(10, value + 1))} aria-label="Aumentar quantidade"><Plus className="h-4 w-4" /></Button>
                </div>
              </div>
            </div>
          </div>

          {extraList.map((item, i) => (
            <div key={`${item.model}-${item.size}`} className="mt-5 flex gap-4 border-t pt-5">
              <img src={helmetImageFor(item.model) ?? productImage} alt={item.model} className="h-24 w-24 shrink-0 object-contain min-[400px]:h-32 min-[400px]:w-32" />
              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 text-[16px] font-semibold leading-snug">{item.model}</p>
                <p className="mt-1 text-[13px] text-muted-foreground">{item.size}</p>
                <span className="mt-2 inline-block rounded bg-tt-gold/10 px-1.5 py-0.5 text-[11px] font-semibold text-tt-gold">Devolução gratuita</span>
                <div className="mt-2 flex flex-wrap items-end justify-between gap-2">
                  <div className="font-bold text-tt">{brl(unitPrice * item.qty)}</div>
                  <div className="flex h-9 items-center bg-muted">
                    <Button type="button" variant="ghost" size="icon" className="h-9 w-9 rounded-none" onClick={() => setExtraQty(i, item.qty - 1)} aria-label="Diminuir quantidade">{item.qty === 1 ? <Trash2 className="h-4 w-4" /> : <Minus className="h-4 w-4" />}</Button>
                    <span className="w-9 border-x bg-background text-center leading-9">{item.qty}</span>
                    <Button type="button" variant="ghost" size="icon" className="h-9 w-9 rounded-none" disabled={item.qty === 10} onClick={() => setExtraQty(i, item.qty + 1)} aria-label="Aumentar quantidade"><Plus className="h-4 w-4" /></Button>
                  </div>
                </div>
              </div>
            </div>
          ))}

          {!product.id && <CheckoutBlenderPromo value={addons} onChange={setAddons} className="mt-5 border-t pt-5" />}

          <CheckoutAddons value={addons} onChange={setAddons} {...(product.id ? { standaloneProductId: product.id } : {})} />

          <div className="mt-5 space-y-2">
            {shippingOptions.map((option) => {
              const active = ship === option.id;
              const express = option.id === "expresso";
              return (
                <Button key={option.id} type="button" variant="unstyled" size="unstyled" onClick={() => setShip(option.id)} aria-pressed={active}
                  className={`relative flex w-full items-center gap-3 rounded-lg border px-3 py-3 text-left text-[13px] transition-colors ${
                    express
                      ? `animate-express border-tt-gold/60 bg-tt-gold/[0.07] shadow-gold ${active ? "ring-2 ring-tt-gold/70" : ""}`
                      : active ? "border-tt bg-tt-teal/10" : "border-input bg-background"
                  }`}>
                  <span className={`h-4 w-4 shrink-0 rounded-full border-4 ${active ? (express ? "border-tt-gold" : "border-tt") : "border-input"}`} aria-hidden="true" />
                  <span className="min-w-0 flex-1">
                    <b className={`block ${express ? "text-tt-gold" : ""}`}>{option.label}
                      {express && <span className="ml-2 inline-block rounded bg-tt-gold px-1.5 py-0.5 align-middle text-[10px] font-extrabold uppercase tracking-wide text-tt-gold-foreground">Mais rápido</span>}
                    </b>
                    <span className="mt-1 block text-[11px] text-muted-foreground">{option.note}</span>
                  </span>
                  <span className="text-right">{option.price === 0 ? <><b className="block text-tt-green">Grátis</b><s className="text-[11px] text-muted-foreground">{brl(shipping)}</s></> : <b className="text-tt-gold">{brl(option.price)}</b>}</span>
                </Button>
              );
            })}
          </div>
        </section>

        <Gap />
        {productSaving > 0 && <>
          <Button onClick={() => setCouponOpen(!couponOpen)} variant="unstyled" size="unstyled" className="flex w-full items-center gap-2 px-4 py-4 text-left">
            <Ticket className="h-5 w-5 text-tt" />
            <b className="flex-1 text-[17px]">Desconto da loja</b>
            <span className="bg-tt-pink px-2 py-1 font-bold text-tt">- {brl(productSaving)}</span>
            <ChevronRight className="h-5 w-5 text-muted-foreground" />
          </Button>

          {couponOpen && <p className="px-4 pb-4 text-[13px] text-tt-green">Você economizou {brl(productSaving)} neste produto: de {brl(product.listPrice * qty)} por {brl(total)}.</p>}
        </>}
        <Gap />
        <section className="px-4 py-5">
          <h2 className="text-[18px] font-bold">Resumo do pedido</h2>
          {extraList.length > 0 && <SummaryRow label={`Outras Air Fryers (${extraList.reduce((n, x) => n + x.qty, 0)})`} value={brl(extraHelmetsCents(extraList) / 100)} />}
          {extraList.length > 0 && <SummaryRow label="Luva de pilotar moto (brinde)" value={brl(0)} accent />}
          {addons.length > 0 && <div className="mt-4 space-y-2">{addons.map(item => <SummaryRow key={item.id} label={`${addonNames[item.id]}${item.id === 'jacket' ? ` · ${item.size}` : ''}`} value={brl(addonPriceCents[item.id] / 100)} />)}<SummaryRow label="Adicionais" value={brl(addonsCents(addons) / 100)} /></div>}
          <SummaryGroup title="Subtotal do produto" value={brl(subtotal)}>
            {product.listPrice > product.price ? <>
              <SummaryRow label="Preço original" value={brl(product.listPrice * qty)} />
              <SummaryRow label="Desconto promocional" value={`- ${brl(Math.max(0, product.listPrice * qty - (product.id ? 0 : coupon) - subtotal))}`} accent />
            </> : <SummaryRow label="Preço" value={brl(subtotal)} />}
            {!product.id && <SummaryRow label="Cupom da loja" value={`- ${brl(coupon)}`} accent />}
          </SummaryGroup>
          <SummaryGroup title="Subtotal do envio" value={brl(shippingPrice(ship))}>
            {ship === "padrao" ? (
              <>
                <SummaryRow label="Taxa de envio" value={brl(shipping)} />
                <SummaryRow label="Desconto de envio" value={`- ${brl(shippingDiscount)}`} accent />
              </>
            ) : (
              <SummaryRow label="Envio expresso" value={brl(shippingExpress)} />
            )}
          </SummaryGroup>
          <div className="mt-5 flex items-start justify-between border-t pt-5">
            <span className="text-[21px] font-bold">Total</span>
            <div className="text-right"><div className="text-[21px] font-bold">{brl(total)}</div><div className="text-[13px] text-muted-foreground">Impostos inclusos</div></div>
          </div>
        </section>

        <div className="flex items-center justify-between bg-tt-gold/10 px-4 py-3 text-[13px] font-semibold">
          <span>Pagamento seguro</span><span>Pix · aprovação imediata</span>
        </div>

        <section className="px-4 py-5">
          <h2 className="text-[18px] font-bold">Forma de pagamento</h2>
          <div className="mt-3 divide-y">
            <PaymentRow
              icon={<PixIcon className="h-6 w-6 text-pix" />}
              label="Pix"
              selected={payment === "pix"}
              onClick={() => setPayment("pix")}
              detail="Aprovação imediata"
            />
            <PaymentRow
              icon={<CardIcon className="h-5 w-7 text-muted-foreground" />}
              label="Cartão de crédito"
              selected={payment === "card"}
              onClick={() => {
                setPayment("pix");
                setPixNotice(true);
              }}
              detail="Indisponível na promoção"
            />
          </div>
          {pixNotice && (
            <div className="mt-3 flex items-start gap-2 rounded-lg bg-destructive/10 px-3 py-2.5 text-[13px] leading-snug text-destructive">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
              <span><b>A promoção é válida somente para pagamento via Pix.</b></span>
            </div>
          )}
        </section>

        <div className="bg-muted px-4 py-4 text-[12px] leading-relaxed text-muted-foreground">
          O pagamento será realizado via <b className="text-foreground">Pix</b>. A compra será confirmada após a aprovação do pagamento.
          <Link to="/privacidade" className="mt-2 block underline">Privacidade e uso dos dados</Link>
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t bg-background px-4 pb-[max(12px,env(safe-area-inset-bottom))] pt-2 shadow-checkout">
        <div className="mx-auto max-w-[508px] sm:max-w-[388px]">
          {saving > 0 && <div className="mb-2 flex items-center gap-2 text-[12px] font-semibold text-tt">
            <Ticket className="h-5 w-5 shrink-0" aria-hidden="true" />
            Você está economizando {brl(productSaving > 0 ? saving : shippingDiscount)} {productSaving > 0 ? "nesta compra" : "no frete"}.
          </div>}
          <div className="mb-2 flex items-end justify-between"><b className="text-[18px]">Total ({items + addons.length} {items + addons.length === 1 ? "item" : "itens"})</b><b className="text-[21px] text-tt">{brl(total)}</b></div>
          <Button onClick={() => { startCheckout(); if (details) { setFinished(true); } else { setAddressOpen(true); } }} variant="shop" className="h-14 w-full rounded-full text-[18px] font-bold">
            <ShieldCheck className="h-5 w-5" /> {details ? 'Gerar Pix' : 'Continuar com Pix'}
          </Button>
        </div>
      </div>
      {noteOpen && <div className="fixed inset-0 z-40 flex items-end justify-center bg-foreground/50" onClick={() => setNoteOpen(false)}><section role="dialog" aria-label="Nota do pedido" className="w-full max-w-[420px] rounded-t-lg bg-background p-4" onClick={event => event.stopPropagation()}><h2 className="font-bold">Adicionar nota</h2><textarea aria-label="Nota do pedido" maxLength={500} value={note} onChange={event => setNote(event.target.value)} className="my-4 h-28 w-full rounded border border-input p-3 text-[16px]" /><Button variant="shop" className="h-12 w-full" onClick={() => setNoteOpen(false)}>Salvar nota</Button></section></div>}
    </main>
  );
}

function Gap() {
  return <div className="h-2 bg-tt-page" />;
}

function SummaryGroup({ title, value, children }: { title: string; value: string; children: React.ReactNode }) {
  return (
    <div className="mt-5">
      <div className="flex items-center justify-between text-[16px] font-bold"><span className="flex items-center gap-1">{title}<ChevronDown className="h-4 w-4" /></span><span>{value}</span></div>
      <div className="mt-3 space-y-3 pl-4">{children}</div>
    </div>
  );
}

function SummaryRow({ label, value, accent = false }: { label: string; value: string; accent?: boolean }) {
  return <div className="flex justify-between text-[14px]"><span>{label}</span><span className={accent ? "font-semibold text-tt" : "font-semibold"}>{value}</span></div>;
}

function PaymentRow({ icon, label, selected, onClick, detail }: { icon: React.ReactNode; label: string; selected: boolean; onClick: () => void; detail?: string }) {
  return (
    <Button variant="unstyled" size="unstyled" type="button" onClick={onClick} className="flex w-full items-center gap-3 py-4 text-left">
      <span className="flex h-10 w-12 items-center justify-center rounded-xl bg-muted">{icon}</span>
      <span className="flex-1"><span className="block text-[16px] font-semibold">{label}</span>{detail && <span className="mt-1 inline-block bg-tt-pink px-1.5 py-0.5 text-[11px] font-semibold text-tt">{detail}</span>}</span>
      <span className={`flex h-5 w-5 items-center justify-center rounded-full border-2 ${selected ? "border-tt" : "border-input"}`}>{selected && <span className="h-2.5 w-2.5 rounded-full bg-tt" />}</span>
    </Button>
  );
}