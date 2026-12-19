/**
 * Named Meta Pixel events used by WIN-DIA. Every function is a safe no-op unless
 * consent is granted, a Pixel ID is configured and the route is not excluded.
 */
import { trackEvent } from "./metaPixel";
import { addToCartParams, cartParams, viewContentParams } from "./eventData";

type Item = Parameters<typeof viewContentParams>[0];

/** Product detail page viewed. */
export const trackViewContent = (product: Item) =>
  trackEvent("ViewContent", viewContentParams(product), { dedupeMs: 2000 });

/** Call AFTER the product was really added. `qty` = units added by this action. */
export const trackAddToCart = (product: Item, qty: number) =>
  trackEvent("AddToCart", addToCartParams(product, qty));

/** The visitor clicked the button that starts checkout. `items` = whole cart. */
export const trackInitiateCheckout = (items: Item[]) =>
  trackEvent("InitiateCheckout", cartParams(items), { dedupeMs: 3000 });

/** Online payment step reached (Razorpay about to open). `total` = amount payable. */
export const trackAddPaymentInfo = (items: Item[], total: number) =>
  trackEvent("AddPaymentInfo", cartParams(items, total), { dedupeMs: 3000 });
