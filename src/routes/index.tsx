import { createFileRoute } from "@tanstack/react-router";
import { StoreLoading } from "@/components/store-loading";
import { ProductPage } from "@/components/product-page";
import { getRequestOrigin } from "@/lib/origin.functions";
import { STORE_NAME, storeShare } from "@/lib/store-brand";
import { addonNames, addonPriceCents } from "@/lib/checkout-rules";
import { addonImage, addonShort } from "@/lib/addon-catalog";

// The storefront entry point shows the main product. Legacy products remain
// reachable by their own /produto/:id URL for historical orders.
const HOME_PRODUCT = "lanterna-ultra-brilho" as const;
const HOME_COVER = addonImage[HOME_PRODUCT];

export const Route = createFileRoute("/")({
  loader: async () => ({ origin: await getRequestOrigin(), cover: HOME_COVER }),
  head: ({ loaderData }) => {
    const name = addonNames[HOME_PRODUCT];
    const price = (addonPriceCents[HOME_PRODUCT] / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
    const desc = `${addonShort[HOME_PRODUCT]} · ${price} com frete grátis.`;
    const shareImage = loaderData?.origin ? `${loaderData.origin}${storeShare}` : "";
    return {
      meta: [
        { title: `${name} — ${STORE_NAME}` },
        { name: "description", content: desc },
        { property: "og:title", content: `${name} — ${STORE_NAME}` },
        { property: "og:description", content: desc },
        { property: "og:type", content: "product" },
        { name: "twitter:card", content: "summary_large_image" },
        ...(shareImage ? [{ property: "og:image", content: shareImage }, { name: "twitter:image", content: shareImage }] : []),
      ],
      links: [{ rel: "preload", as: "image", href: HOME_COVER, fetchPriority: "high" }],
    };
  },
  component: () => <ProductPage id={HOME_PRODUCT} />,
  pendingComponent: StoreLoading,
  pendingMs: 0,
  pendingMinMs: 0,
});
