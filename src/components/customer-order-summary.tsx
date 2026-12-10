import { addonImage } from '@/lib/addon-catalog';
import { orderProduct } from '@/lib/order-product';
import { MapPin, Package } from 'lucide-react';
import { productImage, helmetImageFor } from '@/lib/product-images';
import { shippingOptions, addonNames, addonPriceCents, unitPrice, type CheckoutAddon, type ExtraHelmet, type ShippingChoice } from '@/lib/checkout-rules';
import type { CheckoutDetails } from '@/components/checkout-address';

export type CustomerOrderSummaryProps = {
  option: string;
  quantity: number;
  shipping: ShippingChoice;
  details: CheckoutDetails;
  amount: number;
  addons?: CheckoutAddon[];
  extraHelmets?: ExtraHelmet[];
};

export function CustomerOrderSummary({ option, quantity, shipping, details, amount, addons = [], extraHelmets = [] }: CustomerOrderSummaryProps) {
  const { customer, address } = details;
  const product = orderProduct(option);
  const variant = !product.id ? option : product.id === "jacket" ? option.split(" · ")[1] : product.id === "arvore-natal-kit" ? option.split(" · ").slice(1).join(" · ") : "";
  const optionText = [variant, `Quantidade: ${quantity}`].filter(Boolean).join(" · ");
  return (
    <section aria-label="Resumo do seu pedido" className="border-t px-4 py-5">
      <h2 className="flex items-center gap-2 text-[16px] font-semibold"><Package className="h-4 w-4 text-tt" />Resumo do seu pedido</h2>
      <div className="mt-4 flex gap-3">
        <img src={product.id ? addonImage[product.id] : helmetImageFor(option) ?? productImage} alt={option} width={80} height={80} className="h-20 w-20 shrink-0 rounded-md border object-contain" />
        <div className="min-w-0 text-[13px]">
          <p className="font-semibold leading-snug">{product.name}</p>
          <p className="mt-1 text-muted-foreground">{optionText}</p>
          <p className="mt-1 text-muted-foreground">{shippingOptions.find(item => item.id === shipping)?.label}</p>
        </div>
      </div>
      {extraHelmets.map((item, i) => <div key={`h${i}`} className="mt-3 flex justify-between gap-3 text-[13px]"><span className="min-w-0">{item.model} · {item.size} × {item.qty}</span><b className="shrink-0">{(unitPrice * item.qty).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</b></div>)}
      {addons.map(item => <div key={item.id} className="mt-3 flex justify-between gap-3 text-[13px]"><span className="min-w-0">{addonNames[item.id]}{item.id === 'jacket' ? ` · ${item.size}` : ''}</span><b className="shrink-0">{(addonPriceCents[item.id] / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</b></div>)}
      <div className="mt-4 flex justify-between gap-3 border-t pt-3 text-[14px] font-semibold"><span>Total do pedido</span><span className="text-tt">{(amount / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</span></div>
      <div className="mt-4 flex items-start gap-2 border-t pt-4 text-[13px]">
        <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-tt-teal" />
        <div className="min-w-0 break-words">
          <h3 className="font-semibold">Endereço de entrega</h3>
          <p className="mt-2 font-medium">{customer.name}</p>
          <p className="mt-1 text-muted-foreground">{address.street}, {address.number}{address.complement ? ` · ${address.complement}` : ''}</p>
          <p className="text-muted-foreground">{address.neighborhood} · {address.city}/{address.state}</p>
          <p className="text-muted-foreground">CEP {address.zipcode.replace(/^(\d{5})(\d{3})$/, '$1-$2')}</p>
        </div>
      </div>
    </section>
  );
}