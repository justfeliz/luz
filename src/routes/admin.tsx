import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/admin")({
  head: () => ({ meta: [
    { title: "Painel administrativo — Luzevela" },
    { name: "description", content: "Pedidos e vendas da loja Luzevela." },
    { property: "og:title", content: "Painel administrativo Luzevela" },
    { property: "og:description", content: "Pedidos e vendas da loja." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex" },
  ] }),
  component: Outlet,
});
