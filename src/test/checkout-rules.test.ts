import { describe,it,expect } from 'vitest';
import { unitPrice, totalCents, verifiedStatus, orderSchema, storeProductIds, checkoutAddonIds, checkoutOffers } from '@/lib/checkout-rules';
describe('Kitchen checkout extras', () => {
 it('offers the PE60 first followed by the three kitchen extras', () => { expect(checkoutAddonIds).toEqual(['panela-pressao-pe60', 'frigideiras-caribe', 'mixer-m14', 'cesto-silicone']); });
 it('adds the PE60 once for R$ 72,00 regardless of Air Fryer quantity', () => { expect(totalCents(2, 'padrao', [{ id: 'panela-pressao-pe60' }])).toBe(13668 + 7200); });
 it('adds the Tramontina three-piece set once for R$ 43,00', () => { expect(totalCents(2, 'padrao', [{ id: 'frigideiras-caribe' }])).toBe(13668 + 4300); });
 it('adds the Mondial mixer once for R$ 38,00', () => { expect(totalCents(2, 'padrao', [{ id: 'mixer-m14' }])).toBe(13668 + 3800); });
 it('adds the silicone basket once for R$ 9,99', () => { expect(totalCents(2, 'padrao', [{ id: 'cesto-silicone' }])).toBe(13668 + 999); });
 it('validates new extras and preserves the blender promotion in the total', () => { const addons = [{ id: 'frigideiras-caribe' }, { id: 'mixer-m14' }, { id: 'cesto-silicone' }, { id: 'liquidificador-promo' }] as const; expect(orderSchema.shape.addons.safeParse(addons).success).toBe(true); expect(totalCents(1, 'padrao', [...addons])).toBe(20733); });
});
describe('Mondial storefront orders', () => {
 it('offers all three Christmas extras for the tree without duplicating the main product', () => { expect(checkoutOffers('arvore-natal-kit')).toEqual(['projetor-papai-noel', 'projetor-solar-natal', 'luzes-jardim-natal']); for (const id of storeProductIds) expect(checkoutOffers(id)).not.toContain(id); });
 it('adds the solar projector once for R$ 69,90 regardless of tree quantity', () => { expect(totalCents(2, 'padrao', [{ id: 'projetor-solar-natal' }], 'produto:arvore-natal-kit · 120cm · Verde · 110V')).toBe(13600 + 6990); });
 it('adds the garden lights once for R$ 109,90 regardless of tree quantity', () => { expect(totalCents(2, 'padrao', [{ id: 'luzes-jardim-natal' }], 'produto:arvore-natal-kit · 120cm · Verde · 110V')).toBe(13600 + 10990); });
 it('adds the holographic projector once for R$ 29,90 to the tree checkout', () => { expect(totalCents(2, 'padrao', [{ id: 'projetor-papai-noel' }], 'produto:arvore-natal-kit · 120cm · Verde · 110V')).toBe(13600 + 2990); });
 it('shows the flashlight as the only current storefront product with its battery order bump', () => { expect(storeProductIds).toEqual(['lanterna-ultra-brilho']); expect(totalCents(1, 'padrao', [], 'produto:lanterna-ultra-brilho')).toBe(8990); expect(checkoutOffers('lanterna-ultra-brilho')).toEqual(['bateria-extra-18650']); expect(totalCents(1, 'padrao', [{ id: 'bateria-extra-18650' }], 'produto:lanterna-ultra-brilho')).toBe(12480); });
 it('charges the tree kit by chosen height and rejects a missing variation', () => { expect(totalCents(1, 'padrao', [], 'produto:arvore-natal-kit · 120cm · Verde · 110V')).toBe(6800); expect(totalCents(1, 'padrao', [], 'produto:arvore-natal-kit · 150cm · Nevada · 220V')).toBe(7213); expect(totalCents(2, 'padrao', [], 'produto:arvore-natal-kit · 180cm · Verde · 220V')).toBe(16112); expect(() => totalCents(1, 'padrao', [], 'produto:arvore-natal-kit')).toThrow(); expect(orderSchema.shape.option.safeParse('produto:arvore-natal-kit · 200cm · Verde · 220V').success).toBe(false); });
 it('charges the Christmas products at their store prices', () => { expect(totalCents(1, 'padrao', [], 'produto:projetor-papai-noel')).toBe(2990); expect(totalCents(1, 'padrao', [], 'produto:projetor-solar-natal')).toBe(6990); expect(totalCents(1, 'padrao', [], 'produto:luzes-jardim-natal')).toBe(10990); });
 it('charges the Turbo Power blender at R$ 90,00 per unit', () => { expect(totalCents(2, 'padrao', [], 'produto:liquidificador-l99')).toBe(18000); });
 it('charges the Bianca Rice cooker at R$ 121,50', () => { expect(totalCents(1, 'padrao', [], 'produto:panela-arroz-bianca')).toBe(12150); });
 it('charges the PE60 pressure cooker at R$ 72,00', () => { expect(totalCents(1, 'padrao', [], 'produto:panela-pressao-pe60')).toBe(7200); });
 it('charges the Turbo Chef processor at R$ 284,99', () => { expect(totalCents(1, 'padrao', [], 'produto:multiprocessador-turbo-chef')).toBe(28499); });
 it('validates each new standalone order and rejects duplicate primary products', () => { for (const id of storeProductIds) { const opt = id === 'arvore-natal-kit' ? 'produto:arvore-natal-kit · 120cm · Verde · 110V' : `produto:${id}`; expect(orderSchema.shape.option.safeParse(opt).success).toBe(true); expect(() => totalCents(1, 'padrao', [{ id }], opt)).toThrow('Produto duplicado'); } });
 it('offers the Turbo Power blender as a checkout promo at R$ 48,00', () => { expect(totalCents(1, 'padrao', [{ id: 'liquidificador-promo' }])).toBe(6834 + 4800); expect(orderSchema.shape.addons.safeParse([{ id: 'liquidificador-promo' }]).success).toBe(true); });
});
describe('Pix checkout safety',()=>{
 it('charges standalone products without a helmet and multiplies only product quantity',()=>{expect(totalCents(1,'padrao',[],'produto:lavadora')).toBe(7678);expect(totalCents(2,'padrao',[],'produto:charger')).toBe(4668);expect(totalCents(1,'padrao',[],'produto:jacket · Tam XL')).toBe(3907);});
 it('rejects missing jacket size and duplicate standalone product extras',()=>{expect(orderSchema.shape.option.safeParse('produto:jacket').success).toBe(false);expect(()=>totalCents(1,'padrao',[{id:'lavadora'}],'produto:lavadora')).toThrow();});
 it('adds the optional jacket once for R$ 39,07',()=>{expect(totalCents(1,'padrao',[{id:'jacket',size:'M'}])).toBe(10741);expect(totalCents(2,'padrao',[{id:'jacket',size:'XL'}])).toBe(17575);});
 it('keeps the Vonder washer at R$ 76,78 (excluded from the 20% raise)',()=>{expect(totalCents(1,'padrao',[{id:'lavadora'}])).toBe(6834+7678);});
 it('gives 50% off the compressor (R$ 73,96) and charger (R$ 46,68)',()=>{expect(totalCents(1,'padrao',[{id:'compressor'}])).toBe(6834+3698);expect(totalCents(1,'padrao',[{id:'charger'}])).toBe(6834+2334);});
 it('keeps the Athlon module at R$ 114,78 (excluded from the 20% raise)',()=>{expect(totalCents(1,'padrao',[{id:'athlon'}])).toBe(18312);});
 it('adds the optional wash kit for R$ 31,04',()=>{expect(totalCents(1,'padrao',[{id:'wash-kit'}])).toBe(9938);});
 it('charges both chosen extras without altering free shipping',()=>{expect(totalCents(1,'padrao',[{id:'jacket',size:'L'},{id:'wash-kit'}])).toBe(13845);});
 it('rejects duplicate extras and unsupported jacket sizes',()=>{expect(()=>totalCents(1,'padrao',[{id:'wash-kit'},{id:'wash-kit'}])).toThrow();expect(orderSchema.shape.addons.safeParse([{id:'jacket',size:'invalid'}]).success).toBe(false);});
 it('charges the R$ 68.34 ticket',()=>{expect(unitPrice).toBe(68.34);});
 it('keeps the display-only store coupon out of the charged amount and keeps free standard shipping',()=>{expect(totalCents(1)).toBe(6834);expect(totalCents(2)).toBe(13668);});
 it('adds R$ 8,91 only when express shipping is chosen',()=>{expect(totalCents(1,'expresso')).toBe(7725);expect(totalCents(2,'expresso')).toBe(14559);});
 it('accepts only the two delivery choices',()=>{expect(orderSchema.shape.shipping.safeParse('padrao').success).toBe(true);expect(orderSchema.shape.shipping.safeParse('expresso').success).toBe(true);expect(orderSchema.shape.shipping.safeParse('helicoptero').success).toBe(false);});
 it('rejects quantities outside the existing 1–10 limit',()=>{expect(()=>totalCents(0)).toThrow();expect(()=>totalCents(11)).toThrow();});
 it('confirms only the matched provider reference and amount',()=>{expect(verifiedStatus({id:'prov-1',amount:87.9,status:'paid'},'prov-1',8790)).toBe('approved');expect(()=>verifiedStatus({id:'other',amount:87.9,status:'paid'},'prov-1',8790)).toThrow();expect(()=>verifiedStatus({id:'prov-1',amount:0.01,status:'paid'},'prov-1',8790)).toThrow();});
 it('does not treat pending as paid and maps expired to failed',()=>{expect(verifiedStatus({id:'prov-1',amount:87.9,status:'pending'},'prov-1',8790)).toBe('pending');expect(verifiedStatus({id:'prov-1',amount:87.9,status:'expired'},'prov-1',8790)).toBe('failed');});
 it('rejects unsupported kit selections',()=>{expect(orderSchema.shape.option.safeParse('Branco - 12V').success).toBe(false);expect(orderSchema.shape.option.safeParse('Preto/Inox · 220V').success).toBe(true);});
 it('accepts decimal strings returned by live PixNerva',()=>{expect(verifiedStatus({id:'prov-1',amount:'81.23',status:'pending'},'prov-1',8123)).toBe('pending');expect(verifiedStatus({id:'prov-1',amount:'81.23',status:'paid'},'prov-1',8123)).toBe('approved');});
 it('rejects malformed and mismatched string amounts',()=>{for(const amount of ['',null,true,'81,23','-81.23','8123','NaN'])expect(()=>verifiedStatus({id:'prov-1',amount,status:'paid'},'prov-1',8123)).toThrow();});
 it('maps failed and refunded explicitly',()=>{expect(verifiedStatus({id:'prov-1',amount:81.23,status:'failed'},'prov-1',8123)).toBe('failed');expect(verifiedStatus({id:'prov-1',amount:81.23,status:'refunded'},'prov-1',8123)).toBe('refunded');});
});

import { totalCents as tc2 } from '@/lib/checkout-rules';
import { describe as d2, it as i2, expect as e2 } from 'vitest';
d2('capacetes extras', () => {
  i2('cada capacete extra soma R$ 68,34 por unidade', () => {
    e2(tc2(1, 'padrao', [], 'Capacete', [{ model: 'Branco/Inox', size: '110V', qty: 2 }, { model: 'Vermelho/Inox', size: '220V', qty: 1 }])).toBe(6834 * 4);
  });
  i2('não aceita capacete extra em pedido de outro produto', () => {
    e2(() => tc2(1, 'padrao', [], 'produto:lavadora', [{ model: 'Branco/Inox', size: '110V', qty: 1 }])).toThrow();
  });
});
