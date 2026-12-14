import { describe, it, expect } from "@jest/globals";
import { parseConsent } from "../consent";
import {
  isTrackingExcludedPath,
  getContentId,
  viewContentParams,
  addToCartParams,
  cartParams,
} from "../eventData";

describe("parseConsent", () => {
  it("accepts only granted/denied", () => {
    expect(parseConsent("granted")).toBe("granted");
    expect(parseConsent("denied")).toBe("denied");
    expect(parseConsent(null)).toBeNull();
    expect(parseConsent("true")).toBeNull();
    expect(parseConsent("")).toBeNull();
  });
});

describe("isTrackingExcludedPath", () => {
  it.each([
    "/admin", "/admin/orders", "/login", "/register", "/reset-password",
    "/auth/callback", "/profile/orders", "/order-confirmation", "/track",
    "/track-order", "/receipt", "/api/orders",
  ])("excludes %s", (p) => expect(isTrackingExcludedPath(p)).toBe(true));

  it.each(["/", "/shop", "/product/everyday-garlic", "/cart", "/checkout", "/wishlist"])(
    "tracks %s", (p) => expect(isTrackingExcludedPath(p)).toBe(false)
  );

  it("treats unknown path as excluded", () => expect(isTrackingExcludedPath(null)).toBe(true));
});

const garlic = { id: "everyday-garlic", _id: "everyday-garlic", name: "Garlic Flavour", price: 384, qty: 1 };
const onion = { id: "everyday-onion", name: "Onion Flavour", price: 384, qty: 1 };

describe("event parameters", () => {
  it("content id is the catalog id", () => expect(getContentId(garlic)).toBe("everyday-garlic"));

  it("ViewContent uses list price in INR", () => {
    const p = viewContentParams(garlic);
    expect(p).toMatchObject({ content_ids: ["everyday-garlic"], value: 384, currency: "INR", content_type: "product" });
  });

  it("AddToCart value = price x quantity added", () => {
    const p = addToCartParams(garlic, 3);
    expect(p.value).toBe(1152);
    expect(p.contents[0]).toEqual({ id: "everyday-garlic", quantity: 3, item_price: 384 });
  });

  it("AddToCart never returns invalid quantity", () => {
    expect(addToCartParams(garlic, 0).contents[0].quantity).toBe(1);
    expect(addToCartParams(garlic, -4).contents[0].quantity).toBe(1);
  });

  it("InitiateCheckout uses order-wide bundle pricing (2 bundles = Rs 640)", () => {
    const p = cartParams([garlic, onion]);
    expect(p.value).toBe(640);
    expect(p.num_items).toBe(2);
    expect(p.content_ids).toEqual(["everyday-garlic", "everyday-onion"]);
  });

  it("AddPaymentInfo can override value with the payable total", () => {
    expect(cartParams([garlic, onion], 576).value).toBe(576);
  });

  it("contains no personal data keys", () => {
    const keys = Object.keys(cartParams([garlic])).join();
    expect(keys).not.toMatch(/email|phone|name|address|pincode/i);
  });
});