/**
 * Behaviour tests for the Pixel engine using a minimal simulated browser
 * (no real network, no real Meta). Verifies CODE behaviour only; live checks in
 * Pixel Helper / Events Manager are separate (see docs/meta-pixel-events.md).
 */
import { describe, it, expect, beforeEach, jest } from "@jest/globals";

type G = Record<string, unknown>;
const g = globalThis as unknown as G;

function setupBrowser(path: string, storedConsent: string | null) {
  const store: Record<string, string> = {};
  if (storedConsent) store["windia_marketing_consent"] = storedConsent;
  const scripts: string[] = [];
  g.window = {
    location: { pathname: path },
    localStorage: {
      getItem: (k: string) => (k in store ? store[k] : null),
      setItem: (k: string, v: string) => { store[k] = v; },
    },
    dispatchEvent: () => true,
    addEventListener: () => {},
    removeEventListener: () => {},
  };
  g.document = {
    createElement: () => ({} as { src?: string }),
    head: { appendChild: (s: { src?: string }) => { scripts.push(String(s.src)); } },
  };
  return {
    scripts,
    setConsent: (v: string) => { store["windia_marketing_consent"] = v; },
    setPath: (p: string) => { (g.window as { location: { pathname: string } }).location.pathname = p; },
    calls: () => ((g.window as { fbq?: { queue: unknown[][] } }).fbq?.queue ?? []),
  };
}

async function freshEngine() {
  jest.resetModules();
  return await import("../metaPixel");
}

beforeEach(() => {
  process.env.NEXT_PUBLIC_META_PIXEL_ID = "123456789012345";
});

describe("Meta Pixel engine", () => {
  it("does NOT load or send anything before the visitor decides", async () => {
    const b = setupBrowser("/shop", null);
    const m = await freshEngine();
    expect(m.loadPixel()).toBe(false);
    expect(m.trackEvent("PageView")).toBeNull();
    expect(b.scripts).toHaveLength(0);
    expect((g.window as { fbq?: unknown }).fbq).toBeUndefined();
  });

  it("does NOT load or send anything when consent is declined", async () => {
    const b = setupBrowser("/shop", "denied");
    const m = await freshEngine();
    expect(m.trackEvent("AddToCart", { value: 1 })).toBeNull();
    expect(b.scripts).toHaveLength(0);
  });

  it("loads once and sends events with an eventID after consent", async () => {
    const b = setupBrowser("/shop", "granted");
    const m = await freshEngine();
    const id1 = m.trackEvent("PageView");
    const id2 = m.trackEvent("ViewContent", { value: 384, currency: "INR" });
    expect(id1).toBeTruthy();
    expect(id2).toBeTruthy();
    expect(id1).not.toBe(id2);
    expect(b.scripts).toEqual(["https://connect.facebook.net/en_US/fbevents.js"]);
    const inits = b.calls().filter((c) => c[0] === "init");
    expect(inits).toEqual([["init", "123456789012345"]]);
    const track = b.calls().filter((c) => c[0] === "track");
    expect(track[0]).toEqual(["track", "PageView", {}, { eventID: id1 }]);
  });

  it("never loads on excluded routes, even with consent", async () => {
    const b = setupBrowser("/admin/orders", "granted");
    const m = await freshEngine();
    expect(m.trackEvent("PageView")).toBeNull();
    expect(b.scripts).toHaveLength(0);
  });

  it("does nothing when the Pixel ID is missing or invalid", async () => {
    process.env.NEXT_PUBLIC_META_PIXEL_ID = "not-a-number";
    const b = setupBrowser("/shop", "granted");
    const m = await freshEngine();
    expect(m.trackEvent("PageView")).toBeNull();
    expect(b.scripts).toHaveLength(0);
  });

  it("stops after consent is withdrawn and resumes after re-accept, without a second script", async () => {
    const b = setupBrowser("/shop", "granted");
    const m = await freshEngine();
    expect(m.trackEvent("PageView")).toBeTruthy();

    b.setConsent("denied");
    m.revokePixel();
    expect(m.trackEvent("AddToCart", {})).toBeNull();
    expect(b.calls().some((c) => c[0] === "consent" && c[1] === "revoke")).toBe(true);

    b.setConsent("granted");
    expect(m.trackEvent("AddToCart", {})).toBeTruthy();
    expect(b.scripts).toHaveLength(1);
    expect(b.calls().filter((c) => c[0] === "init")).toHaveLength(1);
    expect(b.calls().filter((c) => c[0] === "consent" && c[1] === "grant").length).toBe(2);
  });

  it("suppresses an identical event inside the dedupe window only when asked", async () => {
    setupBrowser("/checkout", "granted");
    const m = await freshEngine();
    expect(m.trackEvent("InitiateCheckout", { value: 1 }, { dedupeMs: 3000 })).toBeTruthy();
    expect(m.trackEvent("InitiateCheckout", { value: 1 }, { dedupeMs: 3000 })).toBeNull();
    // AddToCart has no dedupe window: two real clicks = two events
    expect(m.trackEvent("AddToCart", { value: 1 })).toBeTruthy();
    expect(m.trackEvent("AddToCart", { value: 1 })).toBeTruthy();
  });

  it("disables the Pixel's own pushState PageView to avoid duplicates", async () => {
    setupBrowser("/shop", "granted");
    const m = await freshEngine();
    m.loadPixel();
    expect((g.window as { fbq: { disablePushState: boolean } }).fbq.disablePushState).toBe(true);
    expect((g.window as { fbq: { allowDuplicatePageViews: boolean } }).fbq.allowDuplicatePageViews).toBe(true);
  });
});