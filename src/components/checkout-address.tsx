import { setLeadDraft } from '@/lib/lead-tracker';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowLeft, Trash2, Truck, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { buyerSchema, addressSchema } from '@/lib/checkout-rules';
import { readCheckoutDraft, writeCheckoutDraft } from '@/lib/checkout-draft';

export type CheckoutDetails = {
  customer: { name: string; email: string; document: string; phone: string };
  address: { street: string; number: string; complement: string; neighborhood: string; city: string; state: string; zipcode: string };
  defaultAddress: boolean;
};
export const emptyDetails: CheckoutDetails = {
  customer: { name: '', email: '', document: '', phone: '' },
  address: { street: '', number: '', complement: '', neighborhood: '', city: '', state: '', zipcode: '' },
  defaultAddress: true,
};

export function CheckoutAddress({ initial, onSave, onClose }: { initial: CheckoutDetails | null; onSave: (value: CheckoutDetails) => void; onClose: (draft: CheckoutDetails) => void }) {
  const [details, setDetails] = useState(initial ?? emptyDetails);
  const [draftReady, setDraftReady] = useState(false);
  useEffect(() => {
    const saved = readCheckoutDraft();
    if (saved) setDetails(saved);
    setDraftReady(true);
  }, []);
  useEffect(() => { if (draftReady) writeCheckoutDraft(details); }, [details, draftReady]);
  const [error, setError] = useState('');
  const [invalidFields, setInvalidFields] = useState<string[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => { if (scrollRef.current) scrollRef.current.scrollTop = 0; window.scrollTo(0, 0); }, []);
  const field = (group: 'customer' | 'address', key: string, label: string, autoComplete = 'off', maxLength = 200) => (
    <label className="block min-w-0 border-b bg-background px-4 pb-2 pt-3 focus-within:border-tt">
    <span className="block text-[12px] leading-snug text-muted-foreground">{label}</span>
    <input name={key} aria-label={label} aria-invalid={invalidFields.includes(key)} required={key !== 'complement'} type={key === 'email' ? 'email' : key === 'phone' ? 'tel' : 'text'} inputMode={['phone', 'zipcode'].includes(key) ? 'numeric' : undefined} autoComplete={autoComplete} maxLength={maxLength}
      value={group === 'customer' ? details.customer[key as keyof CheckoutDetails['customer']] : details.address[key as keyof CheckoutDetails['address']]}
      onChange={event => {
        const raw = event.target.value;
        const value = key === 'zipcode' ? raw.replace(/\D/g, '').slice(0, 8).replace(/^(\d{5})(\d)/, '$1-$2') : raw;
        setInvalidFields(previous => previous.filter(field => field !== key));
        setDetails(previous => { const next = { ...previous, [group]: { ...previous[group], [key]: value } }; setLeadDraft({ ...next.customer, ...next.address } as Record<string, string>); return next; });
        if (key === 'zipcode') {
          const digits = value.replace(/\D/g, '');
          if (digits.length === 8) {
            fetch(`https://viacep.com.br/ws/${digits}/json/`).then(r => r.json()).then(d => {
              if (d.erro) return;
              setDetails(previous => previous.address.zipcode.replace(/\D/g, '') !== digits ? previous : ({ ...previous, address: { ...previous.address, street: d.logradouro || previous.address.street, neighborhood: d.bairro || previous.address.neighborhood, city: d.localidade || previous.address.city, state: d.uf || previous.address.state } }));
            }).catch(() => {});
          }
        }
      }}
      className="h-9 w-full min-w-0 bg-background text-[16px] outline-none aria-invalid:text-destructive" />
    </label>
  );
  function save(event: FormEvent) {
    event.preventDefault();
    const customer = buyerSchema.safeParse(details.customer);
    const address = addressSchema.safeParse(details.address);
    if (!customer.success || !address.success) {
      const issues = [...(!customer.success ? customer.error.issues : []), ...(!address.success ? address.error.issues : [])];
      const fields = issues.map(issue => String(issue.path[0]));
      setInvalidFields(fields);
      setError('Confira os campos destacados antes de gerar o Pix.');
      const form = event.currentTarget as HTMLFormElement;
      const firstField = fields[0];
      const input = firstField ? form.elements.namedItem(firstField) : null;
      if (input instanceof HTMLElement) { input.focus(); input.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
      return;
    }
    setError('');
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    onSave({ customer: customer.data, address: address.data, defaultAddress: details.defaultAddress });
  }
  return <main aria-label="Endereço de entrega" className="h-dvh overflow-hidden bg-tt-page text-foreground"><form noValidate onSubmit={save} className="mx-auto flex h-full max-w-[508px] flex-col bg-tt-page sm:max-w-[420px]">
    <header className="grid min-h-14 shrink-0 border-b grid-cols-[44px_minmax(0,1fr)_44px] items-center bg-background px-2">
      <Button variant="ghost" size="icon" onClick={() => { writeCheckoutDraft(details); onClose(details); }} type="button" aria-label="Voltar ao resumo"><ArrowLeft /></Button>
      <h1 className="min-w-0 text-center text-[16px] font-semibold">Adicionar o novo endereço</h1>
      <Button variant="ghost" size="icon" type="button" aria-label="Limpar endereço" onClick={() => {setDetails(emptyDetails); setError(''); setInvalidFields([]);}}><Trash2 /></Button>
    </header>
    <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-4">
    <div className="grid grid-cols-2 gap-2 px-3 py-4">
      <div className="flex min-w-0 items-center gap-2 rounded-md bg-tt-teal/10 p-3"><Truck className="h-5 w-5 shrink-0 text-tt-teal" /><div className="min-w-0"><b className="text-[13px]">Frete grátis</b><p className="text-[11px] text-muted-foreground">Desconto no envio</p></div></div>
      <div className="flex min-w-0 items-center gap-2 rounded-md bg-tt-gold/10 p-3"><ShieldCheck className="h-5 w-5 shrink-0 text-tt-gold" /><b className="text-[13px]">Pagamento seguro</b></div>
    </div>
    <h2 className="px-4 py-2 text-[13px] text-muted-foreground">Informações de contato</h2>
    {field('customer', 'name', 'Nome completo', 'name')}
    <div className="grid grid-cols-[80px_minmax(0,1fr)] items-center bg-background"><span className="pl-4 text-[13px]">BR +55</span>{field('customer', 'phone', 'Telefone com DDD', 'tel-national', 15)}</div>
    {field('customer', 'email', 'E-mail', 'email')}
    <h2 className="px-4 pb-2 pt-5 text-[13px] text-muted-foreground">Informações de endereço</h2>
    {field('address', 'zipcode', 'CEP/Código postal', 'postal-code', 9)}
    <div className="grid grid-cols-2">{field('address', 'state', 'Estado/UF', 'address-level1', 2)}{field('address', 'city', 'Cidade', 'address-level2')}</div>
    {field('address', 'neighborhood', 'Bairro/Distrito', 'address-level3')}
    {field('address', 'street', 'Endereço (Rua, Avenida, etc.)', 'address-line1')}
    {field('address', 'number', 'Nº da residência (ou s/n)', 'off', 20)}
    {field('address', 'complement', 'Apartamento, bloco, unidade etc. (opcional)', 'address-line2', 100)}
    <h2 className="px-4 pb-2 pt-5 text-[13px] text-muted-foreground">Configurações</h2>
    <label className="flex items-center justify-between bg-background px-4 py-4 text-[14px] font-semibold">Definir como padrão<input type="checkbox" role="switch" checked={details.defaultAddress} onChange={event => setDetails(value => ({...value, defaultAddress: event.target.checked}))} className="h-5 w-5 accent-tt-green" /></label>
    </div>
    <footer className="shrink-0 border-t bg-background px-4 pb-[max(12px,env(safe-area-inset-bottom))] pt-3"><div className="mx-auto max-w-[476px] sm:max-w-[388px]">{error && <p role="alert" className="mb-2 text-sm text-destructive">{error}</p>}<p className="mb-2 text-[11px] leading-relaxed text-muted-foreground">Seus dados são usados para processar o pagamento e a entrega do pedido.</p><Button type="submit" variant="shop" className="h-12 w-full font-bold"><ShieldCheck className="h-5 w-5" />Salvar e gerar Pix</Button></div></footer>
  </form></main>;
}