import { describe, it, expect } from "vitest";
import { helmetImageFor, productAssets } from "@/lib/product-images";
import { helmetModels } from "@/lib/checkout-rules";

describe("foto pequena do capacete no painel", () => {
  it("liga o modelo do pedido à foto certa, mesmo com tamanho e frete no nome", () => {
    expect(helmetImageFor("Vermelho/Inox · 220V")).toBe(productAssets[2]!.url);
    expect(helmetImageFor("Branco/Inox · 110V · padrao")).toBe(productAssets[1]!.url);
    expect(helmetImageFor("Preto Analógica")).toBe(productAssets[3]!.url);
  });

  it("cada uma das 4 cores tem uma foto diferente", () => {
    const urls = helmetModels.map((m) => helmetImageFor(m));
    expect(urls.every(Boolean)).toBe(true);
    expect(new Set(urls).size).toBe(4);
  });

  it("deixa sem foto o nome genérico e nomes desconhecidos", () => {
    expect(helmetImageFor("Capacete")).toBeUndefined();
    expect(helmetImageFor("Capacete · Tam 60")).toBeUndefined();
    expect(helmetImageFor("Kit Ferramentas 4 em 1")).toBeUndefined();
    expect(helmetImageFor("")).toBeUndefined();
    expect(helmetImageFor(null)).toBeUndefined();
  });
});
