import p1 from "@/assets/helmet-1.webp.asset.json";
import p2 from "@/assets/helmet-2.webp.asset.json";
import p3 from "@/assets/helmet-3.webp.asset.json";
import p4 from "@/assets/helmet-4.webp.asset.json";
import p5 from "@/assets/helmet-5.webp.asset.json";
import p6 from "@/assets/helmet-6.webp.asset.json";
import p7 from "@/assets/helmet-7.webp.asset.json";
import p8 from "@/assets/helmet-8.webp.asset.json";
import p9 from "@/assets/helmet-9.webp.asset.json";
import p10 from "@/assets/helmet-10.webp.asset.json";
import p11 from "@/assets/helmet-11.webp.asset.json";
import p12 from "@/assets/helmet-12.webp.asset.json";
import { helmetModels } from "@/lib/checkout-rules";

// Fotos da Air Fryer: as 4 primeiras são as cores, na mesma ordem das opções.
export const productAssets = [p1, p2, p3, p4, p5, p6, p7, p8, p9, p10, p11, p12];
export const productImages = productAssets.map((a) => a.url);
export const productImage = p1.url;

const normalize = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();

/**
 * Foto pequena do capacete correspondente ao nome da opção do pedido
 * ("Norisk FF302 Soul Rosa Fosco · Tam 60" -> foto do modelo).
 * Retorna undefined para "Capacete" genérico ou nome desconhecido.
 */
export function helmetImageFor(optionName?: string | null): string | undefined {
  if (!optionName) return undefined;
  const base = normalize(optionName.split(" · ")[0] ?? optionName);
  if (!base || base === "capacete") return undefined;
  const exact = helmetModels.findIndex((model) => normalize(model) === base);
  if (exact >= 0) return productAssets[exact]?.url;
  const partial = helmetModels.findIndex(
    (model) => normalize(model).startsWith(base) || base.startsWith(normalize(model)),
  );
  return partial >= 0 ? productAssets[partial]?.url : undefined;
}
