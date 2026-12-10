// Single source of truth for the order-tracking widget used by the storefront.
// Browser-safe: no server imports, so it can be used in routes and components.

export const ORDER_TRACKING_LOJA = "b-4c5069d0";

export const ORDER_TRACKING_URL = `https://rastreio-sua-encomenda.com/rastreio?loja=${ORDER_TRACKING_LOJA}`;

export const ORDER_TRACKING_WIDGET_URL = "https://rastreio-sua-encomenda.com/widget.js";
