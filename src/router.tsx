import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";

export const getRouter = () => {
  const queryClient = new QueryClient();
  let firstRender = true;

  const router = createRouter({
    routeTree,
    context: { queryClient },
    // Skip the first post-hydration reset so a shopper who already scrolled is not thrown back to the top.
    scrollRestoration: () => {
      if (firstRender) { firstRender = false; return false; }
      return true;
    },
    defaultPreloadStaleTime: 0,
  });

  return router;
};
