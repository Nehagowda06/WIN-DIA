// datetime-local inputs hold a naive LOCAL string ("2026-12-15T23:59").
// Convert to a proper UTC ISO string for the API/DB (IST 23:59 → 18:29Z).
export const toUtcIso = (localValue) =>
  localValue ? new Date(localValue).toISOString() : null;

// DB timestamptz (UTC) → local "YYYY-MM-DDTHH:mm" for datetime-local inputs.
export const toLocalInput = (isoValue) => {
  if (!isoValue) return "";
  const date = new Date(isoValue);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
    `T${pad(date.getHours())}:${pad(date.getMinutes())}`
  );
};

export function formatMinOrder(value) {
  return value ? `₹${value}` : "-";
}

export function formatUsage(timesUsed, usageLimit) {
  return `${timesUsed || 0}${usageLimit ? ` / ${usageLimit}` : ""}`;
}

// Shows the expiry in the admin's LOCAL time (e.g. "15 Dec 2026, 23:59"),
// so a 23:59 IST expiry displays as 23:59 — not 18:29.
export function formatExpiry(expiresAt) {
  if (!expiresAt) return "-";
  const date = new Date(expiresAt);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

// Shared payload builder for Create and Edit — includes the timezone conversion.
export function buildCouponPayload(form) {
  return {
    code: form.code.trim().toUpperCase(),
    description: form.description.trim() || null,
    discount_type: form.discount_type,
    discount_value: form.discount_value === "" ? null : parseFloat(form.discount_value),
    min_order_amount: form.min_order_amount ? parseFloat(form.min_order_amount) : null,
    max_discount_amount: form.max_discount_amount ? parseFloat(form.max_discount_amount) : null,
    usage_limit: form.usage_limit ? parseInt(form.usage_limit, 10) : null,
    starts_at: toUtcIso(form.starts_at),
    expires_at: toUtcIso(form.expires_at),
  };
}

// Converts a coupon from the API into the string-based shape CouponForm expects,
// turning UTC timestamps back into local datetime-local strings.
export function couponToForm(coupon) {
  const toInput = (value) =>
    value === null || value === undefined ? "" : String(value);
  return {
    code: coupon.code || "",
    description: coupon.description || "",
    discount_type: coupon.discount_type || "percentage",
    discount_value: toInput(coupon.discount_value),
    min_order_amount: toInput(coupon.min_order_amount),
    max_discount_amount: toInput(coupon.max_discount_amount),
    usage_limit: toInput(coupon.usage_limit),
    starts_at: toLocalInput(coupon.starts_at),
    expires_at: toLocalInput(coupon.expires_at),
  };
}
