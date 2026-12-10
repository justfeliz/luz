import "./lib/error-capture";

import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";
import { BACKEND_ORIGIN } from "./lib/site-origin";

type ServerEntry = {
  fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> | Response;
};

let serverEntryPromise: Promise<ServerEntry> | undefined;

async function getServerEntry(): Promise<ServerEntry> {
  if (!serverEntryPromise) {
    serverEntryPromise = import("@tanstack/react-start/server-entry").then(
      (m) => (m.default ?? m) as ServerEntry,
    );
  }
  return serverEntryPromise;
}

// h3 swallows in-handler throws into a normal 500 Response with body
// {"unhandled":true,"message":"HTTPError"} — try/catch alone never fires for those.
async function normalizeCatastrophicSsrResponse(response: Response): Promise<Response> {
  if (response.status < 500) return response;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return response;

  const body = await response.clone().text();
  if (!isH3SwallowedErrorBody(body)) return response;

  console.error(consumeLastCapturedError() ?? new Error(`h3 swallowed SSR error: ${body}`));
  return new Response(renderErrorPage(), {
    status: 500,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

function isH3SwallowedErrorBody(body: string): boolean {
  try {
    const payload = JSON.parse(body) as { unhandled?: unknown; message?: unknown };
    return payload.unhandled === true && payload.message === "HTTPError";
  } catch {
    return false;
  }
}

// On Vercel the backend keys live only in Lovable hosting, so payments, orders,
// webhooks and tracking are forwarded to the Lovable-published origin.
const LOVABLE_ORIGIN = BACKEND_ORIGIN;

async function proxyBackendOnVercel(request: Request): Promise<Response | null> {
  const onVercel = typeof process !== "undefined" && !!process.env?.["VERCEL"];
  if (!onVercel) return null;
  const url = new URL(request.url);
  // Vercel has no /cdn-cgi/trace; expose the visitor country for the pixel region check.
  if (url.pathname === "/__geo") {
    return Response.json({ host: url.hostname, loc: request.headers.get("x-vercel-ip-country") ?? null }, { headers: { "cache-control": "no-store" } });
  }
  if (!url.pathname.startsWith("/_serverFn") && !url.pathname.startsWith("/api/")) return null;
  const origin = request.headers.get("origin");
  if (url.pathname.startsWith("/_serverFn") && origin && origin !== url.origin) {
    return new Response("Forbidden", { status: 403 });
  }
  const headers = new Headers(request.headers);
  headers.delete("host");
  // Same-origin checks run on the Lovable side, so present the request as coming from there.
  headers.set("origin", LOVABLE_ORIGIN);
  headers.delete("referer");
  for (const name of ["x-visitor-ip", "x-visitor-country", "x-visitor-city", "x-visitor-region"]) headers.delete(name);
  // Pass the real visitor network/location (otherwise Lovable sees Vercel's server).
  const h = request.headers;
  const ip = (h.get("x-real-ip") ?? h.get("x-forwarded-for") ?? "").split(",")[0]?.trim();
  if (ip) headers.set("x-visitor-ip", ip);
  for (const [from, to] of [["x-vercel-ip-country", "x-visitor-country"], ["x-vercel-ip-city", "x-visitor-city"], ["x-vercel-ip-country-region", "x-visitor-region"]] as const) {
    const v = h.get(from); if (v) headers.set(to, v);
  }
  const hasBody = request.method !== "GET" && request.method !== "HEAD";
  let res: Response;
  try { res = await fetch(LOVABLE_ORIGIN + url.pathname + url.search, {
    method: request.method,
    headers,
    body: hasBody ? await request.arrayBuffer() : null,
    redirect: "manual",
  }); } catch {
    return new Response("Service unavailable", { status: 503, headers: { "cache-control": "no-store" } });
  }
  const out = new Headers(res.headers);
  out.delete("content-encoding");
  out.delete("content-length");
  return new Response(res.body, { status: res.status, headers: out });
}

export default {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    const proxied = await proxyBackendOnVercel(request);
    if (proxied) return proxied;
    try {
      const handler = await getServerEntry();
      const response = await handler.fetch(request, env, ctx);
      return await normalizeCatastrophicSsrResponse(response);
    } catch (error) {
      console.error(error);
      return new Response(renderErrorPage(), {
        status: 500,
        headers: { "content-type": "text/html; charset=utf-8" },
      });
    }
  },
};
