import { z } from 'zod';
import { utmifyTrackingSchema } from './utmify-tracking';
export const unitPrice = 68.34;
export const oldPrice = 599;
/** Display-only marketing line: never deducted from the charged amount. */
export const coupon = 10;
export const shipping = 26.6;
export const shippingDiscount = 26.6;
export const shippingExpress = 8.91;
export const shippingOptions = [
 { id: 'padrao', label: 'Entrega Padrão', note: 'Prazo confirmado após informar o CEP', price: 0 },
 { id: 'expresso', label: 'Envio Expresso', note: 'Separação e postagem prioritárias', price: shippingExpress },
] as const;
export const shippingChoice = z.enum(['padrao', 'expresso']);
export type ShippingChoice = z.infer<typeof shippingChoice>;
export const shippingPrice = (choice: z.infer<typeof shippingChoice>) => {
 const valid = shippingChoice.parse(choice);
 return shippingOptions.find(o => o.id === valid)?.price ?? 0;
};
export const jacketSizes = ['S', 'M', 'L', 'XL', '2XL', '3XL'] as const;
/** Christmas tree kit variations: price depends only on height. */
export const treeSizes = ['120cm', '150cm', '180cm'] as const;
export const treeColors = ['Verde', 'Nevada'] as const;
export const treeVoltages = ['110V', '220V'] as const;
export const treeSizeCents: Record<typeof treeSizes[number], number> = { '120cm': 6800, '150cm': 7213, '180cm': 8056 };
export const treeSizeListCents: Record<typeof treeSizes[number], number> = { '120cm': 13600, '150cm': 14426, '180cm': 16112 };
export const treeSizeItems: Record<typeof treeSizes[number], number> = { '120cm': 46, '150cm': 58, '180cm': 58 };
export const treeOption = (size: string, color: string, voltage: string) => `produto:arvore-natal-kit · ${size} · ${color} · ${voltage}`;
export const treeOptions = treeSizes.flatMap(size => treeColors.flatMap(color => treeVoltages.map(voltage => treeOption(size, color, voltage))));
const treeSizeOf = (option: string) => treeSizes.find(size => option.startsWith(`produto:arvore-natal-kit · ${size} · `));
/** Legacy additional products remain valid for historical orders. */
export const simpleAddonIds = ['lavadora', 'wash-kit', 'athlon', 'compressor', 'charger', 'comunicador', 'luva', 'lona', 'cavalete', 'mini-bomba'] as const;
/** Visible storefront products; legacy IDs remain valid for existing orders. */
export const storeProductIds = ['lanterna-ultra-brilho'] as const;
/** Former storefront products, kept valid for historical orders. */
export const legacyStoreProductIds = ['arvore-natal-kit', 'projetor-papai-noel', 'projetor-solar-natal', 'luzes-jardim-natal', 'liquidificador-l99', 'panela-arroz-bianca', 'multiprocessador-turbo-chef'] as const;
export const checkoutAddonIds = ['panela-pressao-pe60', 'frigideiras-caribe', 'mixer-m14', 'cesto-silicone'] as const;
/** Order bump offered only with the flashlight. */
export const extraBatteryAddonIds = ['bateria-extra-18650'] as const;
/** Promoção "leve também" do checkout: liquidificador a R$ 48,00 (preço promocional, distinto da loja). */
export const promoAddonIds = ['liquidificador-promo'] as const;
export const addonIds = [...new Set(['jacket', ...simpleAddonIds, ...checkoutAddonIds, ...extraBatteryAddonIds, ...storeProductIds, ...legacyStoreProductIds, ...promoAddonIds] as const)];
export type AddonId = typeof addonIds[number];
export const christmasCheckoutAddonIds = ['projetor-papai-noel', 'projetor-solar-natal', 'luzes-jardim-natal'] as const;
/** Checkout extras are only shown when they make sense for the product being bought. */
export const checkoutOffers = (primaryId?: AddonId) => {
  if (primaryId === 'lanterna-ultra-brilho') return [...extraBatteryAddonIds];
  if (primaryId === 'arvore-natal-kit') return [...christmasCheckoutAddonIds];
  return [...checkoutAddonIds, ...christmasCheckoutAddonIds].filter(id => id !== primaryId);
};
export const addonSchema = z.union([
 z.object({ id: z.literal('jacket'), size: z.enum(jacketSizes) }).strict(),
 z.object({ id: z.enum([...simpleAddonIds, ...checkoutAddonIds, ...extraBatteryAddonIds, ...storeProductIds, ...legacyStoreProductIds, ...promoAddonIds]) }).strict(),
]);
export const addonsSchema = z.array(addonSchema).max(addonIds.length).refine(items => new Set(items.map(item => item.id)).size === items.length, 'Adicional duplicado');
export type CheckoutAddon = z.infer<typeof addonSchema>;
/** Prices in cents. Fixed by the owner: lavadora, athlon. The rest are 50% off the reference price, then raised 20% (2026-11-03). */
export const addonPriceCents: Record<AddonId, number> = { 'frigideiras-caribe': 4300, 'mixer-m14': 3800, 'cesto-silicone': 999, jacket: 3907, lavadora: 7678, 'wash-kit': 3104, athlon: 11478, compressor: 3698, charger: 2334, comunicador: 16199, luva: 3415, lona: 4794, cavalete: 7194, 'mini-bomba': 4794, 'liquidificador-l99': 9000, 'panela-arroz-bianca': 12150, 'panela-pressao-pe60': 7200, 'multiprocessador-turbo-chef': 28499, 'liquidificador-promo': 4800, 'projetor-papai-noel': 2990, 'projetor-solar-natal': 6990, 'luzes-jardim-natal': 10990, 'arvore-natal-kit': 6800, 'lanterna-ultra-brilho': 8990, 'bateria-extra-18650': 3490 };
/** Reference (struck-through) price in cents for the 50%-off items. */
export const addonListPriceCents: Partial<Record<AddonId, number>> = { compressor: 7396, charger: 4668, comunicador: 32398, luva: 6829, lona: 9588, cavalete: 14388, 'mini-bomba': 9588, 'liquidificador-l99': 15990, 'panela-arroz-bianca': 22990, 'multiprocessador-turbo-chef': 31700, 'liquidificador-promo': 15990, 'projetor-papai-noel': 17990, 'projetor-solar-natal': 25990, 'luzes-jardim-natal': 31990, 'arvore-natal-kit': 13600 };
export const addonNames: Record<AddonId, string> = {
 'projetor-papai-noel': 'Projetor Holográfico de Papai Noel · Projeção de 2 m com Controle',
 'projetor-solar-natal': 'Projetor Solar de Natal MerryDecor · À Prova d\'Água',
 'luzes-jardim-natal': 'Luzes de Natal para Jardim JollyPorch · Controle pelo App',
 'arvore-natal-kit': 'Árvore de Natal Kit Completo · Enfeites + Pisca-Pisca LED',
 'lanterna-ultra-brilho': 'Lanterna Ultra Brilho Longo Alcance 100% Inox',
 'bateria-extra-18650': 'Bateria 18650 Extra · Recarregável',
 'frigideiras-caribe': 'Jogo de Frigideiras Tramontina Caribe Preto · 3 Peças',
 'mixer-m14': 'Mixer Mondial Turbo 3 em 1 M-14 · 127V',
 'cesto-silicone': 'Cesto de Silicone Quadrado com Alças para Air Fryer · 20 × 20 cm',
 'liquidificador-l99': 'Liquidificador Mondial Turbo Power L-99 FB Preto 550W 110V',
 'panela-arroz-bianca': 'Panela de Arroz Mondial Bianca Rice 5 NPE-05-5X Branca 400W 110V',
 'panela-pressao-pe60': 'Panela de Pressão Elétrica Mondial Master Cooker PE60 6L Preto/Inox 127V',
 'multiprocessador-turbo-chef': 'Multiprocessador Mondial Turbo Chef 9 em 1 MPN-01-BF Preto 1000W 110V',
 'liquidificador-promo': 'Liquidificador Mondial Turbo Power L-99 FB Preto 550W 110V (promoção)',
 jacket: 'Jaqueta Norisk Tornado Preto/Cinza',
 lavadora: 'Lavadora de Alta Pressão Vonder LAV 1600',
 'wash-kit': 'Kit Lavagem Automotiva Vonixx + Acessórios Yamase',
 athlon: 'Módulo Athlon M250X Central de Injeção Eletrônica Programável',
 compressor: 'Mini Compressor Digital Portátil Cartel com Calibrador e Lanterna',
 charger: 'Carregador Inteligente de Bateria Woosh 12V 6A Bivolt',
 comunicador: 'Intercomunicador V6 Plus Bluetooth 5.2 · 2 Unidades',
 luva: 'Luva Impermeável Moto NDK Sport Térmica com Refletivo',
 lona: 'Capa / Lona para Cobrir Moto Impermeável',
 cavalete: 'Cavalete Central Universal para Motos Cross e Trilha',
 'mini-bomba': 'Mini Bomba Compressor de Ar Portátil Recarregável',
};
/** Whether a standalone `produto:` option names a valid product and, when required, its variation. */
export const validStandaloneOption = (id: AddonId, option: string) => id === 'jacket' ? jacketSizes.some(size => option === `produto:jacket · Tam ${size}`) : id === 'arvore-natal-kit' ? treeOptions.includes(option) : option === `produto:${id}`;
/** Unit price of a standalone product option (tree price follows the chosen height). */
export const standaloneCents = (id: AddonId, option: string) => { const size = id === 'arvore-natal-kit' ? treeSizeOf(option) : undefined; return size ? treeSizeCents[size] : addonPriceCents[id]; };
export const standaloneListCents = (id: AddonId, option: string) => { const size = id === 'arvore-natal-kit' ? treeSizeOf(option) : undefined; return size ? treeSizeListCents[size] : addonListPriceCents[id] ?? addonPriceCents[id]; };
export const addonsCents = (items: CheckoutAddon[] = []) => addonsSchema.parse(items).reduce((sum, item) => sum + addonPriceCents[item.id], 0);
export const totalCents = (qty: number, choice: z.infer<typeof shippingChoice> = 'padrao', addons: CheckoutAddon[] = [], option = 'Capacete', extras: ExtraHelmet[] = []) => {
 const id = addonIds.find(id => option.split(' · ')[0] === `produto:${id}`);
 if (option.startsWith('produto:') && (!id || !validStandaloneOption(id, option))) throw new Error('Produto inválido');
 if (id && addons.some(item => item.id === id)) throw new Error('Produto duplicado');
 const extraList = extraHelmetsSchema.parse(extras);
 if (id && extraList.length) throw new Error('Capacetes extras só em pedido de capacete');
 return (id ? standaloneCents(id, option) : Math.round(unitPrice * 100)) * z.number().int().min(1).max(10).parse(qty) + extraHelmetsCents(extraList) + Math.round(shippingPrice(choice) * 100) + addonsCents(addons);
};
const digits = (value: string) => value.replace(/\D/g, '');
export const FIXED_CHECKOUT_CPF = '99408925009';
/** Validates a Brazilian CPF (11 digits, check digits, not all repeated). */
export function isValidCpf(value: string) {
 const d = value.replace(/\D/g, '');
 if (!/^\d{11}$/.test(d) || /^(\d)\1{10}$/.test(d)) return false;
 const check = (len: number) => { let sum = 0; for (let i = 0; i < len; i++) sum += Number(d[i]) * (len + 1 - i); const r = (sum * 10) % 11; return r === 10 ? 0 : r; };
 return check(9) === Number(d[9]) && check(10) === Number(d[10]);
}
export const buyerSchema = z.object({
 name: z.string().trim().min(3).max(120),
 email: z.string().trim().email().max(200),
 document: z.string().optional().transform(() => FIXED_CHECKOUT_CPF),
 phone: z.string().transform(digits).pipe(z.string().regex(/^\d{10,11}$/)),
});
export const addressSchema = z.object({
 street: z.string().trim().min(2).max(200), number: z.string().trim().min(1).max(20),
 complement: z.string().trim().max(100), neighborhood: z.string().trim().min(2).max(100),
 city: z.string().trim().min(2).max(100), state: z.string().trim().toUpperCase().regex(/^(AC|AL|AP|AM|BA|CE|DF|ES|GO|MA|MT|MS|MG|PA|PB|PR|PE|PI|RJ|RN|RS|RO|RR|SC|SP|SE|TO)$/),
 zipcode: z.string().transform(digits).pipe(z.string().regex(/^\d{8}$/)),
});
export const helmetModels = [
 'Preto/Inox',
 'Branco/Inox',
 'Vermelho/Inox',
 'Preto Analógica',
] as const;
export const helmetSizes = ['110V', '220V'] as const;
const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
const optionPattern = new RegExp(`^(Capacete|Air Fryer|(${helmetModels.map(escapeRe).join('|')})( · (${helmetSizes.join('|')}))?)$`);
/** Extra helmet models in the same purchase, each priced at unitPrice per unit. */
export const extraHelmetSchema = z.object({ model: z.enum(helmetModels), size: z.enum(helmetSizes), qty: z.number().int().min(1).max(10) }).strict();
export const extraHelmetsSchema = z.array(extraHelmetSchema).max(30);
export type ExtraHelmet = z.infer<typeof extraHelmetSchema>;
export const extraHelmetsCents = (items: ExtraHelmet[] = []) => extraHelmetsSchema.parse(items).reduce((sum, item) => sum + Math.round(unitPrice * 100) * item.qty, 0);
export const extraHelmetsDescription = (items: unknown) => { const p = extraHelmetsSchema.safeParse(items ?? []); return p.success ? p.data.map(i => `${i.model} · ${i.size} × ${i.qty}`).join('; ') : ''; };
export const orderSchema = z.object({
 id: z.string().uuid(), token: z.string().regex(/^[a-f0-9]{64}$/),
 option: z.string().refine(value => optionPattern.test(value) || addonIds.some(id => validStandaloneOption(id, value))), quantity: z.number().int().min(1).max(10),
 shipping: shippingChoice,
 addons: addonsSchema.default([]),
 extraHelmets: extraHelmetsSchema.default([]),
 customer: buyerSchema, address: addressSchema,
 leadId: z.string().uuid().optional(),
 leadSecret: z.string().regex(/^[a-f0-9]{64}$/).optional(),
 trackingParameters: utmifyTrackingSchema.optional(),
});
export const accessSchema = orderSchema.pick({id:true, token:true});
// The live GET endpoint returns decimal amounts as strings despite the documentation's numeric example.
export const providerAmountSchema = z.union([z.number().finite().nonnegative(), z.string().regex(/^\d+(?:\.\d{1,2})?$/).transform(Number)]);
export const providerStatusSchema = z.object({
 id: z.string(), amount: providerAmountSchema,
 status: z.enum(['pending','paid','failed','refunded','expired']),
});
const statusByProvider: Record<string, string> = { pending: 'pending', paid: 'approved', failed: 'failed', refunded: 'refunded', expired: 'failed' };
export function verifiedStatus(raw: unknown, providerId: string, amountCents: number) {
 const data = providerStatusSchema.parse(raw);
 if (data.id !== providerId || Math.round(data.amount * 100) !== amountCents) throw new Error('Transaction mismatch');
 return statusByProvider[data.status] ?? 'failed';
}
export const hashToken = async (token: string) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token)))).map(b => b.toString(16).padStart(2,'0')).join('');
