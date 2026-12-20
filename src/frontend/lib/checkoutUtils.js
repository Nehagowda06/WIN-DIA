export const LOCAL_ADDRESS_KEY = "checkoutAddress";

// Keeps a copy of the just-placed order for the confirmation page. Guests have
// no session, so they can't fetch the order from the (authenticated) API.
export function rememberOrder(order, patch = {}) {
  try {
    sessionStorage.setItem("lastOrder", JSON.stringify({ ...order, ...patch }));
  } catch {
    // Storage unavailable — confirmation page falls back to the API
  }
}

// Safe JSON reader: returns null instead of throwing when the body is empty or not JSON
export async function readJson(res) {
  try {
    const text = await res.text();
    if (!text) return null;
    return JSON.parse(text);
  } catch {
    return null;
  }
}
