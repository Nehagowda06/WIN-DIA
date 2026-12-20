/**
 * Shared order status step arrays and label maps.
 *
 * Two variants live here because the two customer-facing order pages use
 * intentionally different step sets:
 *  - OrderConfirmationPage shows a "confirmed" step for online orders.
 *  - track-order shows a "paid" step for online orders and shorter labels.
 *
 * Both pages import their constants from this module instead of defining
 * their own copies.
 */

// ── OrderConfirmationPage variant ────────────────────────────────────────────

// DTDC Tracking stages - simplified for customer view
export const getStatusSteps = (isCOD) => {
  if (isCOD) {
    return ["placed", "confirmed", "shipped", "out_for_delivery", "delivered", "payment_collected"];
  }
  return ["placed", "confirmed", "shipped", "out_for_delivery", "delivered"];
};

export const getStatusLabels = (isCOD) => {
  if (isCOD) {
    return {
      placed: "Order Placed",
      confirmed: "Order Confirmed",
      shipped: "In Transit",
      out_for_delivery: "Out for Delivery",
      delivered: "Delivered",
      payment_collected: "Payment Collected",
    };
  }
  return {
    placed: "Order Placed",
    confirmed: "Order Confirmed",
    shipped: "In Transit",
    out_for_delivery: "Out for Delivery",
    delivered: "Delivered",
  };
};

// ── track-order variant ─────────────────────────────────────────────────────

export const COD_STEPS = ["placed", "confirmed", "shipped", "out_for_delivery", "delivered", "payment_collected"];

export const COD_LABELS = {
  placed: "Order Placed", confirmed: "Confirmed", shipped: "Shipped",
  out_for_delivery: "Out for Delivery", delivered: "Delivered", payment_collected: "Payment Collected",
};

export const ONLINE_STEPS = ["placed", "paid", "shipped", "out_for_delivery", "delivered"];

export const ONLINE_LABELS = {
  placed: "Order Placed", paid: "Payment Confirmed", shipped: "Shipped",
  out_for_delivery: "Out for Delivery", delivered: "Delivered",
};
