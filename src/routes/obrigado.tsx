import { createFileRoute, Link } from '@tanstack/react-router';
import { useEffect, useRef, useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { Check, Clock, RefreshCw, ShieldCheck, ShoppingBag } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { checkPix } from '@/lib/pixnerva.functions';
import { readThankYouSession, type ThankYouSession } from '@/lib/thank-you-session';
import { OrderThankYou } from '@/components/order-thank-you';
import { setLeadPage } from '@/lib/lead-tracker';
import { storeAvatar } from '@/lib/store-brand';

type State = 'checking' | 'confirmed' | 'pending' | 'failed' | 'none';

export const Route = createFileRoute('/obrigado')({
  head: () => ({
    meta: [
      { title: 'Pagamento confirmado | Luzevela' },
      { name: 'description', content: 'Confirmação de pagamento e resumo do seu pedido Luzevela.' },
      { property: 'og:title', content: 'Pagamento confirmado | Luzevela' },
      { property: 'og:description', content: 'Seu pedido Luzevela está confirmado.' },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary' },
      { name: 'robots', content: 'noindex, nofollow' },
      ...(storeAvatar.startsWith('https://') ? [{ property: 'og:image', content: storeAvatar }, { name: 'twitter:image', content: storeAvatar }] : []),
    ],
  }),
  component: ThankYouPage,
});

function ThankYouPage() {
  const check = useServerFn(checkPix);
  const [session, setSession] = useState<ThankYouSession | null>(null);
  const [state, setState] = useState<State>('checking');
  const [retry, setRetry] = useState(0);
  const settled = useRef(false);

  useEffect(() => {
    const found = readThankYouSession(sessionStorage.getItem('maxforca-pix'));
    if (!found) { setState('none'); return; }
    setSession(found);
    // The payment screen hands over only an order it already saw approved; anything else is re-read from the server first.
    if (found.order.status === 'approved') { setState('confirmed'); settled.current = true; }
  }, []);

  useEffect(() => {
    if (!session) return;
    let cancelled = false;
    const verify = async () => {
      try {
        const result = await check({ data: session.access });
        if (cancelled) return;
        if (result.status === 'approved') {
          settled.current = true;
          setState('confirmed');
          setLeadPage('Pedido · Pagamento confirmado');
        } else if (result.status && ['failed', 'refunded', 'chargeback'].includes(result.status)) {
          settled.current = true;
          setState('failed');
        } else {
          // Still unpaid, or the lookup itself failed: never leave the customer on a dead spinner.
          setState(previous => (previous === 'confirmed' ? previous : 'pending'));
        }
      } catch {
        if (!cancelled) setState(previous => (previous === 'confirmed' ? previous : 'pending'));
      }
    };
    void verify();
    const timer = window.setInterval(() => {
      if (settled.current) { window.clearInterval(timer); return; }
      void verify();
    }, 4000);
    return () => { cancelled = true; window.clearInterval(timer); };
  }, [session, check, retry]);

  if (state === 'confirmed' && session) {
    return <OrderThankYou orderId={session.order.id} amount={session.order.amount} option={session.option} quantity={session.quantity} shipping={session.shipping} addons={session.addons} extraHelmets={session.extraHelmets} details={session.details} />;
  }

  const backToCheckout = session ? (
    <Button asChild variant="shop" className="h-12 w-full">
      <Link to="/checkout" search={{ opcao: session.option, qtd: session.quantity, addons: session.addons.map(item => item.id).join(','), extras: session.extraHelmets.length ? JSON.stringify(session.extraHelmets) : '' }}>
        Voltar ao Pix
      </Link>
    </Button>
  ) : null;

  return (
    <main className="min-h-screen bg-tt-page text-foreground">
      <div className="mx-auto flex min-h-screen max-w-[508px] flex-col bg-background pb-[max(24px,env(safe-area-inset-bottom))] sm:max-w-[440px] sm:border-x">
        <header className="flex h-16 items-center justify-center gap-2 border-b text-[14px] font-semibold">
          <img src={storeAvatar} alt="Luzevela" width={32} height={32} className="h-8 w-8 rounded-full" />
          Luzevela
        </header>
        <section className="px-5 py-10 text-center">
          {state === 'checking' && (
            <>
              <span className="mx-auto block h-12 w-12 animate-spin rounded-full border-4 border-muted border-t-pix" aria-hidden="true" />
              <h1 className="mt-5 text-[22px] font-bold">Confirmando seu pagamento</h1>
              <p className="mt-2 text-[14px] leading-relaxed text-muted-foreground">Isso leva alguns segundos. Não feche esta página.</p>
            </>
          )}
          {state === 'pending' && (
            <>
              <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-tt-gold/10 text-tt-gold"><Clock className="h-8 w-8" /></div>
              <h1 className="mt-4 text-[22px] font-bold">Ainda não confirmamos seu pagamento</h1>
              <p className="mt-2 text-[14px] leading-relaxed text-muted-foreground">Assim que o Pix cair, esta página se atualiza sozinha. Se você acabou de pagar, aguarde um instante.</p>
              <div className="mt-6 space-y-3">
                <Button variant="outline" className="h-12 w-full" onClick={() => setRetry(value => value + 1)}><RefreshCw />Verificar agora</Button>
                {backToCheckout}
              </div>
            </>
          )}
          {state === 'failed' && (
            <>
              <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-destructive/10 text-destructive"><Clock className="h-8 w-8" /></div>
              <h1 className="mt-4 text-[22px] font-bold">Pagamento não confirmado</h1>
              <p className="mt-2 text-[14px] leading-relaxed text-muted-foreground">Não encontramos seu Pix aprovado. Você pode gerar um novo código e pagar novamente.</p>
              <div className="mt-6 space-y-3">
                {backToCheckout}
                <Button asChild variant="outline" className="h-12 w-full"><Link to="/">Ir para a loja</Link></Button>
              </div>
            </>
          )}
          {state === 'none' && (
            <>
              <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-muted text-muted-foreground"><ShoppingBag className="h-8 w-8" /></div>
              <h1 className="mt-4 text-[22px] font-bold">Nenhuma compra recente encontrada</h1>
              <p className="mt-2 text-[14px] leading-relaxed text-muted-foreground">Faça uma compra na loja para ver aqui a confirmação e o resumo do seu pedido.</p>
              <div className="mt-6">
                <Button asChild variant="shop" className="h-12 w-full"><Link to="/">Ir para a loja</Link></Button>
              </div>
            </>
          )}
        </section>
        <footer className="mt-auto px-4 pb-6 pt-3">
          <p className="flex items-center justify-center gap-1.5 text-[11px] text-muted-foreground"><ShieldCheck className="h-4 w-4" />Compra protegida do início à entrega</p>
        </footer>
      </div>
    </main>
  );
}
