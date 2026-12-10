import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { StoreLoading } from "@/components/store-loading";
import { STORE_NAME } from "@/lib/store-brand";
import { addonIds, addonNames, type AddonId } from "@/lib/checkout-rules";
import { addonImage, addonShort } from "@/lib/addon-catalog";
import { ProductPage } from "@/components/product-page";

const isAddon = (v: string): v is AddonId => (addonIds as readonly string[]).includes(v);

export const Route = createFileRoute("/produto/$id")({
  loader: ({ params }) => { if (!isAddon(params.id)) throw notFound(); return { id: params.id }; },
  head: ({ loaderData }) => {
    const name = loaderData ? addonNames[loaderData.id] : "Produto";
    const desc = loaderData ? addonShort[loaderData.id] : "Produto da loja";
    return { meta: [
      { title: `${name} — ${STORE_NAME}` }, { name: "description", content: desc },
      { property: "og:title", content: `${name} — ${STORE_NAME}` }, { property: "og:description", content: desc },
      { property: "og:type", content: "product" }, { name: "twitter:card", content: "summary" },
    ], links: loaderData ? [{ rel: "preload", as: "image", href: addonImage[loaderData.id], fetchPriority: "high" }] : [] };
  },
  pendingComponent: StoreLoading, pendingMs: 0, pendingMinMs: 0,
  notFoundComponent: () => <div className="p-8 text-center">Produto não encontrado. <Link to="/loja" className="underline">Voltar à loja</Link></div>,
  component: () => { const { id } = Route.useLoaderData(); return <ProductPage id={id} />; },
});
