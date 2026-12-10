## Storefront UI
- Keep the address form bounded to the visual viewport with a scrolling field area and non-overlaying header/action; this keeps fields and Pix submission reachable above mobile keyboards.
- Keep the model/size sheet viewport-bounded with a scrolling options area and fixed header/action so every model remains reachable on small phones.
- Reuse StoreLoading for storefront route pending states and immediate checkout navigation feedback; never add artificial navigation delays or auto-hide the indicator before navigation finishes.
- Keep the storefront countdown isolated from the offer render, use native gallery scrolling, and mount extra reviews only on demand to avoid recurring whole-page work.
- Preserve the source product experience in the air-fryer and checkout leaf routes; the four tabs remain in-page navigation because fidelity is required.
- Keep the storefront entry point at / on the shared ProductPage showing the Christmas tree kit, with the Air Fryer page at /air-fryer, so the home page and every catalog product page stay the same layout.
- Use the shared Button unstyled variant for exact source controls and the shop variant for checkout actions.
