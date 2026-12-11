import { describe, expect, it } from "vitest";
import server from "../server";

describe("Vercel edge geo", () => {
  it("returns the visitor country for the browser region check", async () => {
    const result = await server.fetch(
      new Request("https://luz.vercel.app/__geo", {
        headers: { "x-vercel-ip-country": "BR" },
      }),
      {},
      {},
    );
    expect(await result.json()).toEqual({ host: "luz.vercel.app", loc: "BR" });
    expect(result.headers.get("cache-control")).toBe("no-store");
  });

  it("does not cache an unknown location", async () => {
    const result = await server.fetch(new Request("https://luz.vercel.app/__geo"), {}, {});
    expect(await result.json()).toEqual({ host: "luz.vercel.app", loc: null });
    expect(result.headers.get("cache-control")).toBe("no-store");
  });
});
