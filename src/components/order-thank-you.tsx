import { useEffect } from 'react';
import { Check, ShieldCheck } from 'lucide-react';
import { Link } from '@tanstack/react-router';
import { Button } from '@/components/ui/button';
import { STORE_NAME, storeAvatar } from '@/lib/store-brand';
import { CustomerOrderSummary, type CustomerOrderSummaryProps } from '@/components/customer-order-summary';
import { clearStoreCart } from '@/lib/store-cart';

// The payment is already confirmed here, so the receipt upload (meant for unpaid orders) stays off this screen.
export function OrderThankYou({ orderId, ...summary }: CustomerOrderSummaryProps & { orderId: string }) {
  useEffect(() => { try { localStorage.removeItem('tribomare_cart'); } catch { /* ignora */ } clearStoreCart(); }, []);
  const firstName = summary.details.customer.name.trim().split(/\s+/)[0];
  return (
    <main className="pix-payment-screen fixed inset-0 z-50 overflow-y-auto bg-tt-page text-foreground">
      <div className="mx-auto min-h-screen max-w-[508px] bg-background pb-[max(24px,env(safe-area-inset-bottom))] sm:max-w-[440px] sm:border-x">
        <header className="flex h-16 items-center justify-center gap-2 border-b text-[14px] font-semibold"><img src={storeAvatar} alt={STORE_NAME} width={32} height={32} className="h-8 w-8 rounded-full" />{STORE_NAME}</header>
        <section className="px-5 py-8 text-center">
          <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-tt-green/10 text-tt-green"><Check className="h-8 w-8" strokeWidth={2.5} /></div>
          <p className="mt-4 text-[13px] font-semibold text-tt-green">Pagamento confirmado</p>
          <h1 className="mt-2 break-words text-[26px] font-bold leading-tight">Obrigado pela compra{firstName ? `, ${firstName}` : ''}!</h1>
          <p className="mt-3 text-[14px] leading-relaxed text-muted-foreground">Recebemos seu pagamento. Seu pedido está confirmado.</p>
          <div className="mt-5 border-y py-3 text-[12px]"><p className="text-muted-foreground">Número do pedido</p><p className="mt-1 break-all font-medium">{orderId}</p></div>
        </section>
        <CustomerOrderSummary {...summary} />
        <footer className="space-y-3 px-4 pt-4"><Button asChild variant="shop" className="h-12 w-full"><Link to="/">Voltar para o início da loja</Link></Button><p className="mt-4 flex items-center justify-center gap-1.5 text-[11px] text-muted-foreground"><ShieldCheck className="h-4 w-4" />Compra confirmada com segurança</p></footer>
      </div>
    </main>
  );
}