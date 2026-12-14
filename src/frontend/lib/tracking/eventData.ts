/**
 * Pure helpers that turn WIN-DIA cart/product objects into Meta Pixel event
 * parameters. Privacy: only product ids, names, quantities, prices, value and
 * currency are produced. No name / email / phone / address is ever read.
 */
import { calculateOrderBundlePricing } from "@/src/frontend/lib/pricing";

export const CURRENCY = "INR";

/** Routes where NO marketing tracking happens (pages, events, or the banner). */
export const TRACKING_EXCLUDED_PREFIXES = [
  "/admin",
  "/api",
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password", // URL contains the visitor's email
  "/auth", // OAuth callback (URL contains an auth code)
  "/profile",
  "/order-confirmation", // URL contains the order id
  "/track", // URL contains the tracking token (also matches /track-order)
  "/receipt",
] as const;

export function isTrackingExcludedPath(pathname: string | null | undefined): boolean {
  if (!pathname) return true; // unknown path => be safe
  return TRACKING_EXCLUDED_PREFIXES.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`) || pathname.startsWith(`${p}-`)
  );
}

type AnyItem = {
  id?: string;
  _id?: string;
  name?: string;
  price?: number | string;
  qty?: number | string;
};

/**
 * The id sent to Meta as content_id: the catalog id used in the cart and product
 * URL (e.g. "everyday-garlic"). Member 3 must send the SAME value.
 */
export function getContentId(item: AnyItem): string {
  return String(item?.id || item?._id || "");
}

function positiveInt(n: unknown, fallback = 1): number {
  const v = Math.floor(Number(n));
  return Number.isFinite(v) && v > 0 ? v : fallback;
}

function toPrice(n: unknown): number {
  const v = Number(n);
  return Number.isFinite(v) && v >= 0 ? v : 0;
}

export type PixelContent = { id: string; quantity: number; item_price: number };

export function buildContents(items: AnyItem[]): PixelContent[] {
  return items
    .map((i) => ({
      id: getContentId(i),
      quantity: positiveInt(i.qty),
      item_price: toPrice(i.price),
    }))
    .filter((c) => c.id !== "");
}

/** ViewContent: one product, value = its list price. */
export function viewContentParams(product: AnyItem) {
  const id = getContentId(product);
  const price = toPrice(product.price);
  return {
    content_type: "product",
    content_ids: [id],
    content_name: product.name || undefined,
    contents: [{ id, quantity: 1, item_price: price }],
    value: price,
    currency: CURRENCY,
  };
}

/** AddToCart: the product just added and the quantity added by this action. */
export function addToCartParams(product: AnyItem, qty: number) {
  const q = positiveInt(qty);
  const id = getContentId(product);
  const price = toPrice(product.price);
  return {
    content_type: "product",
    content_ids: [id],
    content_name: product.name || undefined,
    contents: [{ id, quantity: q, item_price: price }],
    value: price * q,
    currency: CURRENCY,
  };
}

/**
 * InitiateCheckout / AddPaymentInfo: whole cart.
 * `value` defaults to the bundle-priced subtotal (same function the cart and
 * checkout pages use). Pass `value` to override (e.g. total after coupon).
 */
export function cartParams(items: AnyItem[], value?: number) {
  const contents = buildContents(items);
  const subtotal = calculateOrderBundlePricing(contents.map((c) => c.quantity)).subtotal;
  return {
    content_type: "product",
    content_ids: contents.map((c) => c.id),
    contents,
    num_items: contents.reduce((s, c) => s + c.quantity, 0),
    value: typeof value === "number" && Number.isFinite(value) ? value : subtotal,
    currency: CURRENCY,
  };
}
