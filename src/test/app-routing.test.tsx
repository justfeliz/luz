import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId, Outlet } from "@tanstack/react-router";
import { Route as AdminParent } from '@/routes/admin';
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it("keeps admin login separate from the protected panel", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    expect(router.matchRoutes("/admin/login").at(-1)?.routeId).toBe("/admin/login");
    expect(router.matchRoutes("/admin").at(-1)?.routeId).toBe("/_authenticated/admin");
    expect(AdminParent.options.component).toBe(Outlet);
  });
  it("matches a page for / instead of falling back to not found", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes("/");

    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });
});
