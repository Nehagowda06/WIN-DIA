/**
 * Meta Pixel engine for WIN-DIA (browser side). Rules enforced in ONE place:
 *  1. The Pixel script is never downloaded until marketing consent is "granted".
 *  2. Nothing is sent on excluded routes (/admin, auth, account pages ...).
 *  3. The Pixel ID is read only from NEXT_PUBLIC_META_PIXEL_ID.
 *  4. The Pixel is initialised at most once per page load.
 *  5. Every event carries an `eventID` for Conversions API de-duplication.
 */
import { readConsent } from "./consent";
import { isTrackingExcludedPath } from "./eventData";

type Fbq = {
  (...args: unknown[]): void;
  callMethod?: (...args: unknown[]) => void;
  queue?: unknown[];
  push?: Fbq;
  loaded?: boolean;
  version?: string;
  disablePushState?: boolean;
  allowDuplicatePageViews?: boolean;
};

declare global {
  interface Window {
    fbq?: Fbq;
    _fbq?: Fbq;
  }
}

export type PixelEventName =
  | "PageView"
  | "ViewContent"
  | "AddToCart"
  | "InitiateCheckout"
  | "AddPaymentInfo";

const PIXEL_SRC = "https://connect.facebook.net/en_US/fbevents.js";

export function getPixelId(): string | null {
  const id = (process.env.NEXT_PUBLIC_META_PIXEL_ID || "").trim();
  return /^\d{5,20}$/.test(id) ? id : null; // numeric ids only; else disabled
}

let initialised = false;
let revoked = false;

function currentPath(): string {
  return typeof window === "undefined" ? "" : window.location.pathname;
}

/** True only if consent is granted, an ID is configured and the page is allowed. */
export function canTrack(): boolean {
  if (typeof window === "undefined") return false;
  return (
    getPixelId() !== null &&
    readConsent() === "granted" &&
    !isTrackingExcludedPath(currentPath())
  );
}

/** Loads fbevents.js and calls fbq('init') once. Does nothing without consent. */
export function loadPixel(): boolean {
  if (typeof window === "undefined") return false;
  const id = getPixelId();
  if (!id || readConsent() !== "granted") return false;
  if (initialised) {
    if (revoked && window.fbq) {
      window.fbq("consent", "grant"); // declined -> accepted again
      revoked = false;
    }
    return true;
  }

  if (!window.fbq) {
    // Standard Meta bootstrap: a stub that queues calls until fbevents.js loads.
    const stub: Fbq = function (...args: unknown[]) {
      if (stub.callMethod) stub.callMethod(...args);
      else stub.queue!.push(args);
    } as Fbq;
    stub.push = stub;
    stub.loaded = true;
    stub.version = "2.0";
    stub.queue = [];
    window.fbq = stub;
    if (!window._fbq) window._fbq = stub;

    const script = document.createElement("script");
    script.async = true;
    script.src = PIXEL_SRC;
    document.head.appendChild(script);
  }

  // We send PageView ourselves on every route change; stop the Pixel's own
  // history.pushState auto-PageView so views are never counted twice.
  window.fbq.disablePushState = true;
  // By default fbevents.js drops every PageView after the first one in a page
  // load. A Next.js app navigates without reloading, so let our own (already
  // de-duplicated) PageViews through.
  window.fbq.allowDuplicatePageViews = true;
  window.fbq("consent", "grant");
  window.fbq("init", id);
  initialised = true;
  return true;
}

/** Called when consent is withdrawn: stop all further events immediately. */
export function revokePixel(): void {
  if (typeof window !== "undefined" && window.fbq && initialised) {
    window.fbq("consent", "revoke");
    revoked = true;
  }
  // canTrack() already blocks every event while consent is not "granted".
}

export function newEventId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

const recent = new Map<string, number>();

/**
 * Sends one standard event. Returns the eventID used, or null if nothing was
 * sent. `dedupeMs`: ignore an identical event fired again inside this window
 * (protects against double-clicks).
 */
export function trackEvent(
  name: PixelEventName,
  params: Record<string, unknown> = {},
  options: { dedupeMs?: number } = {}
): string | null {
  if (!canTrack()) return null;
  if (!loadPixel() || !window.fbq) return null;

  if (options.dedupeMs) {
    const signature = `${name}|${JSON.stringify(params)}`;
    const now = Date.now();
    const last = recent.get(signature);
    if (last !== undefined && now - last < options.dedupeMs) return null;
    recent.set(signature, now);
  }

  const eventID = newEventId();
  window.fbq("track", name, params, { eventID });
  return eventID;
}

export const trackPageView = () => trackEvent("PageView");
