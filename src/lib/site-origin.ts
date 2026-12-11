// Public storefront address used for payment notifications, share links and ads.
// Set SITE_ORIGIN on the host (Vercel) to the deployed domain.
const serverOrigin = typeof process !== "undefined" ? process.env["SITE_ORIGIN"] : undefined;
const buildOrigin = import.meta.env["VITE_SITE_ORIGIN"] as string | undefined;

export const SITE_ORIGIN = (serverOrigin || buildOrigin || "https://luzevela.com").replace(/\/+$/, "");
