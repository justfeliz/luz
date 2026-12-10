// Fotos pequenas das avaliações. A versão em alta só é baixada quando o cliente amplia a foto.
import r1 from "@/assets/review-1.webp.asset.json";
import r2 from "@/assets/review-2.webp.asset.json";
import r3 from "@/assets/review-3.webp.asset.json";
import r4 from "@/assets/review-4.webp.asset.json";
import r5 from "@/assets/review-5.webp.asset.json";
import r6 from "@/assets/review-6.webp.asset.json";
import r7 from "@/assets/review-7.webp.asset.json";
import r8 from "@/assets/review-8.webp.asset.json";
import r9 from "@/assets/review-9.webp.asset.json";
import r10 from "@/assets/review-10.webp.asset.json";
import r11 from "@/assets/review-11.webp.asset.json";
import r12 from "@/assets/review-12.webp.asset.json";
import r13 from "@/assets/review-13.webp.asset.json";
import r14 from "@/assets/review-14.webp.asset.json";
import r15 from "@/assets/review-15.webp.asset.json";
import r16 from "@/assets/review-16.webp.asset.json";
import r17 from "@/assets/review-17.webp.asset.json";
import r18 from "@/assets/review-18.webp.asset.json";
import g1 from "@/assets/gift-jacket-1.jpg.asset.json";
import g2 from "@/assets/gift-jacket-2.jpg.asset.json";
import g3 from "@/assets/gift-jacket-3.jpg.asset.json";
import t1 from "@/assets/review-1-thumb.webp.asset.json";
import t2 from "@/assets/review-2-thumb.webp.asset.json";
import t3 from "@/assets/review-3-thumb.webp.asset.json";
import t4 from "@/assets/review-4-thumb.webp.asset.json";
import t5 from "@/assets/review-5-thumb.webp.asset.json";
import t6 from "@/assets/review-6-thumb.webp.asset.json";
import t7 from "@/assets/review-7-thumb.webp.asset.json";
import t8 from "@/assets/review-8-thumb.webp.asset.json";
import t9 from "@/assets/review-9-thumb.webp.asset.json";
import t10 from "@/assets/review-10-thumb.webp.asset.json";
import t11 from "@/assets/review-11-thumb.webp.asset.json";
import t12 from "@/assets/review-12-thumb.webp.asset.json";
import t13 from "@/assets/review-13-thumb.webp.asset.json";
import t14 from "@/assets/review-14-thumb.webp.asset.json";
import t15 from "@/assets/review-15-thumb.webp.asset.json";
import t16 from "@/assets/review-16-thumb.webp.asset.json";
import t17 from "@/assets/review-17-thumb.webp.asset.json";
import t18 from "@/assets/review-18-thumb.webp.asset.json";
import j1 from "@/assets/gift-jacket-1-thumb.webp.asset.json";
import j2 from "@/assets/gift-jacket-2-thumb.webp.asset.json";
import j3 from "@/assets/gift-jacket-3-thumb.webp.asset.json";
import box from "@/assets/air-fryer-review-box.jpg.asset.json";
import baking from "@/assets/air-fryer-review-baking.jpg.asset.json";
import appliance from "@/assets/air-fryer-review-appliance.jpg.asset.json";
import cakes from "@/assets/air-fryer-review-cakes.jpg.asset.json";
import boxSmall from "@/assets/air-fryer-review-box-small.webp.asset.json";
import bakingSmall from "@/assets/air-fryer-review-baking-small.webp.asset.json";
import applianceSmall from "@/assets/air-fryer-review-appliance-small.webp.asset.json";
import cakesSmall from "@/assets/air-fryer-review-cakes-small.webp.asset.json";

const thumbs = new Map<string, string>([
  [box.url, boxSmall.url], [baking.url, bakingSmall.url],
  [appliance.url, applianceSmall.url], [cakes.url, cakesSmall.url],
  [r1.url, t1.url], [r2.url, t2.url], [r3.url, t3.url], [r4.url, t4.url],
  [r5.url, t5.url], [r6.url, t6.url], [r7.url, t7.url], [r8.url, t8.url],
  [r9.url, t9.url], [r10.url, t10.url], [r11.url, t11.url], [r12.url, t12.url],
  [r13.url, t13.url], [r14.url, t14.url], [r15.url, t15.url], [r16.url, t16.url],
  [r17.url, t17.url], [r18.url, t18.url],
  [g1.url, j1.url], [g2.url, j2.url], [g3.url, j3.url],
]);

export const reviewThumb = (url: string) => thumbs.get(url) ?? url;
