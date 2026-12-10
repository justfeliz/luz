<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->
## Application architecture
- Keep checkout address drafts in tab-scoped session storage and separate from validated payment details, so back navigation preserves input without allowing incomplete or stale details to generate Pix.
- UTMify snapshots complete URL campaign parameters per order and sends authoritative Pix statuses through a leased server-only queue; use the same order ID, persisted approval time, safe response metadata and existing reconciliation, so retries cannot create duplicate sales or depend on an open tab.
- Checkout extras are opt-in, priced by shared server-safe rules, saved with the order and included in summaries; never accept browser amounts or multiply extras by helmet quantity.
- Admin login reports authentication errors in Portuguese, and awaits session-aware router invalidation before opening the panel so visitors are not bounced by stale access checks.
- Load admin history through shared paged reads with deterministic ordering and no total-record cap; reject failed pages rather than presenting partial totals as complete.
- Browser funnel events have no time-based throttle; deduplicate Purchase by its authoritative order event ID to avoid counting the same paid order twice.
- TikTok browser and server sends share fail-closed region rules; persist the latest lead advertising block and its order-time snapshot, and require both to permit delayed Purchase sends so privacy refusals are not bypassed.
- Keep the Pixel overview in a dedicated admin component with separate evidence, configured events, saved responses, and AI diagnostics; never label locally captured origin or API acceptance as campaign attribution.
- Preserve first authoritative payment approval in paid_at; TikTok retries and daily revenue must use that time rather than mutable order updated_at.
- Use shared Brasília period helpers for admin dates and default to the current calendar day without deleting history; a moving 24-hour window cannot reset at midnight.
- Lead heartbeats report presence while the page is visible and stop when hidden, so an idle tab cannot keep a visitor online.
- Live lead timers distinguish elapsed time since entry from time since last interaction, using shared whole-second helpers so heartbeats cannot reset the entry counter.
- Keep admin contrast and interaction states scoped to `.admin-black`; use responsive grid rows and locally scrollable, selectable daily bars so narrow screens never compress labels or affect storefront styling.
- Store product and review media as project-owned asset pointers; never reference another project’s asset URLs so this app is independent.
- Vercel rewrites `/__l5e/assets-v1/*` to this project's stable Lovable origin so immutable asset pointers keep working outside Lovable without changing checkout or admin requests.
- Use the shared stable backend origin for Vercel forwarding and future payment notifications; browser advertising may use Vercel's same-host `/__geo` country fallback but must remain blocked for unknown or restricted regions.
- Keep guest payment orders private with hashed checkout and per-order webhook capabilities; only admins (user_roles + has_role RLS) may read or update orders from the browser, because customer details must not be public.
- Calculate checkout totals from shared server-safe rules rather than browser-supplied amounts, preserving source prices consistently.
- Collect and validate contact and shipping details in the checkout address screen before opening Pix; keep code and order views within the checkout so navigation preserves the current purchase.
- Render the thank-you screen only on the /obrigado page after authoritative payment approval; the payment screen hands the order over through the browser session, never through the URL.
- Keep reference-store integrations, credentials, unsupported shipping upgrades, and simulated cancellations out of the reproduced checkout; only existing authoritative payment operations may change an order.
- Admin area lives under the managed `_authenticated` layout gated by `has_role(admin)`; first-run setup creates the first admin server-side only while no admin exists, then closes (public sign-up off); no admin email is hardcoded.
- Public `/admin` renders only Outlet so login stays reachable.
- Standalone catalog orders use validated `produto:<id>` options (jacket requires size); shared rules derive prices and product reporting while legacy helmet orders remain unchanged.
- Orders keep own lead_id. Live leads: visitors get a localStorage lead id and report funnel steps via the public trackLead server fn (admin client, first-touch attribution, status never downgrades); admins read leads via has_role RLS + Realtime, because visitors must never read lead data.
- Keep catalog IDs and prices in checkout-rules and images/copy in addon-catalog; use storeProductIds for the visible store and checkoutAddonIds for current checkout bumps, retaining legacy IDs separately in addonIds so replacing offers never changes historical orders or unrelated promotions.
- Deduplicate the combined addon ID registry when store products also appear as checkout extras, so validation limits count distinct products.

- Keep store logo and sharing artwork in the shared store-brand module and derive the favicon from the same user-supplied asset so every surface uses one identity.
- FruitFy connection diagnostics use an empty charge request and require the documented-field validation response; a generic 404 does not establish accepted credentials.
- Keep gallery state inside its memoized component and payment countdowns outside the payment form to avoid whole-page rerenders; load the payment screen during address entry and admin-only fonts in the admin leaf head.
- Use project-owned small image variants for gallery, option and review thumbnails; limit horizontal originals to the current/target neighbors and attach lower-page originals near the viewport, preserving full-resolution inspection and memoizing static photo/review content to avoid work during buying interactions.
- Clamp admin pagination after live updates; keep lead and Pix-attempt history uncapped and surface failed live reads instead of leaving stale online rows visible.
- Retire storefront products by moving their IDs to legacyStoreProductIds, so past orders stay valid while the Loja shows only current products.
- Store product extra photos and demo videos live in addon-media (project-owned asset pointers), separate from prices, so media changes never touch checkout rules.
- Products with variations validate the full option string via validStandaloneOption and price it via standaloneCents (tree price by height), so browser amounts and unknown variations are never accepted.
- ProductPage opens the same bottom selection sheet for cart and direct purchase, confirming the current option through existing cart/checkout helpers so both actions preserve the selected variation.
- CheckoutAddons uses the shared checkoutOffers selector to choose offers by primary product and exclude that product; preserve opt-in selection and shared pricing to prevent duplicate-product checkout failures.
- Router scroll restoration skips the first post-hydration render so early scrolling is not reset to the top; later navigations still reset/restore.
- Campaign links start with a shared TikTok dynamic preset and preserve existing URL parameters; advanced overrides remain optional so one-link generation never needs manual campaign identities.
- Capture integration project-secret fallbacks inside the request, not module evaluation, and reject failed configuration reads so panel overrides/removal cannot erase injected credentials or falsely report missing keys.
- TikTok/Meta browser events are limited to ViewContent, InitiateCheckout and paid-only Purchase; no pre-payment order events, so ad platforms never count unpaid Pix as conversions.
- Gateway fees (percent + fixed per paid sale) live in payment_settings.gateway_fees keyed by gateway id; UTMify net commission subtracts the fee of the order's own gateway, computed by shared gateway-fees rules.
