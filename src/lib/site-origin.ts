// Public storefront address used for payment notifications, share links and ads.
// Set SITE_ORIGIN on the host (Vercel) to the deployed domain.
const env = typeof process !== "undefined" ? process.env : undefined;
const serverOrigin = env?.["SITE_ORIGIN"];
const vercelOrigin = env?.["VERCEL_PROJECT_PRODUCTION_URL"]
  ? `https://${env["VERCEL_PROJECT_PRODUCTION_URL"]}`
  : env?.["VERCEL_URL"]
    ? `https://${env["VERCEL_URL"]}`
    : undefined;
const buildOrigin = import.meta.env["VITE_SITE_ORIGIN"] as string | undefined;

export const SITE_ORIGIN = (serverOrigin || vercelOrigin || buildOrigin || "https://luzevela.com").replace(/\/+$/, "");
