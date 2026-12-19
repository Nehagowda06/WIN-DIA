# WIN-DIA - Meta Pixel (browser) integration - Member 2

## Environment variable
| Name | Where | Notes |
|---|---|---|
| `NEXT_PUBLIC_META_PIXEL_ID` | `.env.local` and the hosting provider's env settings | Numeric Pixel/Dataset ID from Member 1. Public by design. If missing/invalid the Pixel is silently disabled. **Never** put the Conversions API access token in a `NEXT_PUBLIC_` variable. |

(`.env*` is git-ignored, so there is no committed `.env.example`; this table is the reference.)

## Consent
- localStorage key `windia_marketing_consent` = `"granted"` | `"denied"` (absent = undecided = **not granted**).
- Every change dispatches `window` event `windia-consent-change` (detail `{status}`); other tabs are followed via the `storage` event.
- `fbevents.js` is downloaded only after `"granted"`. Decline / undecided = nothing loads, nothing is sent.
- Granted -> declined: `fbq('consent','revoke')` and all further events are blocked immediately. The already-downloaded script cannot be unloaded until the next page load, where it is not loaded at all.
- Footer "Cookie preferences" re-opens the banner (event `windia-open-consent`).
- No tracking, no banner on `/admin`.
- **No PageView/events at all** on: `/admin /api /login /register /forgot-password /reset-password /auth /profile /order-confirmation /track /track-order /receipt` (URLs there contain emails, order ids, tokens or auth codes, and the Pixel sends the page URL to Meta). List lives in `TRACKING_EXCLUDED_PREFIXES` (`src/frontend/lib/tracking/eventData.ts`).

## Browser events
All use `currency: "INR"`. Each is sent with `{ eventID: <uuid> }`.

| Event | Fires when (code location) | Key parameters |
|---|---|---|
| `PageView` | Once per pathname on first load, every Next.js client navigation, back/forward, and when consent is accepted on an already-open page (`components/Tracking/MetaPixel.tsx`). Pixel's own pushState auto-PageView is disabled and `fbq.allowDuplicatePageViews = true` is set, because Meta's script otherwise drops every PageView after the first one in a page load, which hides all client-side navigations. | - |
| `ViewContent` | Product page shown (`ProductDetail.tsx`), once per product per visit | `content_type:"product"`, `content_ids:[id]`, `content_name`, `contents`, `value` = list price |
| `AddToCart` | Right after `dispatch(addToCart)` at the 7 real add sites (product page stepper / combo / recommendations / Buy Now, shop page stepper / combo, wishlist "move to cart"). **Not** on cart "Undo". | `content_ids`, `contents:[{id,quantity,item_price}]`, `value` = price x units added |
| `InitiateCheckout` | Click on Cart "Checkout" button, or product-page "Buy Now" (`CartPage.jsx`, `ProductDetail.tsx`). Not on merely opening `/checkout`. | whole cart: `content_ids`, `contents`, `num_items`, `value` = bundle-priced subtotal (before coupon) |
| `AddPaymentInfo` | **Online payment only**: order created on server, Razorpay window about to open (`CheckoutPage.jsx`). Never for COD. Razorpay's card/UPI form is in Razorpay's own window and cannot be observed, so this means "payment step reached". | same as above, `value` = total payable (after coupon) |
| `Purchase` | **Not sent from the browser.** Member 3 sends it from the server after verified payment. | - |

## For Member 3 (Conversions API)
1. **Event names** must be exactly the Meta standard names above.
2. **content_ids**: the browser uses the catalog id (e.g. `everyday-garlic`, `combo-...`), i.e. cart item `id`. Order items in the DB are UUIDs; map UUID -> this id (slug) before sending, or tell Member 2 if you prefer UUIDs and we switch `getContentId()`.
3. **Deduplication**: each browser event has a fresh UUID `eventID`; it is not stored anywhere yet. Because Purchase is server-only, **no dedupe is needed for Purchase**. If you also want server copies of ViewContent/AddToCart/InitiateCheckout/AddPaymentInfo, tell Member 2 and we will pass `eventID` to an API endpoint (the `trackEvent()` function already returns it). Without that, do **not** send those events from the server (they would be double counted).
4. **Matching cookies**: once the Pixel is loaded the `_fbp` / `_fbc` cookies exist; read them on the server for CAPI `user_data` (only when consent was granted).
5. **Consent**: do not send CAPI events for visitors who declined. The browser consent is in localStorage only, so it must be passed to the server at checkout (not done yet - agree with Member 3).
6. Values are INR in rupees (not paise). Coupon is not included in InitiateCheckout `value`; it is in AddPaymentInfo `value`.

## Manual test script (Pixel Helper + Events Manager)
Use `NEXT_PUBLIC_META_PIXEL_ID=<test pixel>`, Events Manager -> Test events (enter the site URL). Use a fresh incognito window per scenario (clear localStorage).

1. **No consent**: open `/shop`. DevTools -> Network filter `facebook`: nothing; Pixel Helper shows no pixel. Banner visible.
2. **Accept**: click Accept. Network shows `fbevents.js` and a `PageView`; Pixel Helper shows 1 PageView. No refresh needed.
3. **Decline**: fresh window -> Decline. No facebook requests, ever. Reload: still none, banner not shown.
4. **Declined -> accepted**: Footer "Cookie preferences" -> Accept. `fbevents.js` loads, one PageView for the current page.
5. **Accepted -> declined**: Cookie preferences -> Decline. Click Add to Cart: no new facebook request.
6. **PageView navigation**: click Shop -> product -> Cart via links. Exactly one PageView per page. Browser Back/Forward: one PageView each.
7. **ViewContent**: open `/product/everyday-garlic` -> one ViewContent, `value 384`, `INR`, `content_ids ["everyday-garlic"]`.
8. **AddToCart**: press `+` once -> one AddToCart qty 1; press `+` again -> a second one. Cart "Undo" -> none.
9. **InitiateCheckout**: Cart -> Checkout button -> one event, value matches cart subtotal. Opening `/checkout` by typing the URL -> none.
10. **AddPaymentInfo**: choose Pay Online -> Place Order -> one event when Razorpay opens. Choose COD -> none.
11. **Duplicates**: double-click Checkout button -> one InitiateCheckout. Refresh a product page -> one ViewContent per load.
12. **Exclusions**: `/admin` (as admin), `/login`, `/profile`, `/order-confirmation?orderId=...` -> no facebook requests. Order confirmation fires **no** Purchase.
13. In Events Manager, disable "Automatic events / automatic advanced matching" if you see extra events like `SubscribedButtonClick` (this is a Meta-side setting, ask Member 1).

## Test status (code owner: Member 2)
Verified manually in Chrome (Incognito, dummy Pixel ID, Network tab payloads):
- PASS: nothing loads or is sent before consent; Accept loads the Pixel and sends one PageView.
- PASS: PageView on client-side navigation and Back (one per page, after the allowDuplicatePageViews fix).
- PASS: ViewContent (content_ids, value 384, INR, event id present).
- PASS: AddToCart (quantity 1, value 384, INR, event id present, no duplicates).
- PASS: InitiateCheckout from the cart button (value matches the order summary, 1 bundle = 384).
- PASS: Decline stops events; Decline -> Accept sends a PageView without refresh; /login sends nothing; declined visitor sends nothing after reload.
- NOT TESTED: AddPaymentInfo (needs real Razorpay keys and a working checkout).
- NOT TESTED: multi-bundle InitiateCheckout value (expected 640 for 2 bundles), /admin as a logged-in admin, Buy Now, combo add-to-cart, wishlist move-to-cart.
- NOT TESTED: Meta Pixel Helper and Events Manager (needs the real Pixel ID from Member 1). A dummy ID only proves the browser sends requests, not that Meta accepts them.