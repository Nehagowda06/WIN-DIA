// URL-safe slug: lowercase, alphanumeric runs collapsed to single hyphens
export const slugify = (value) =>
  String(value).toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

// Shared validation + coercion for the Add/Edit product form.
// Returns { error } for bad input, or { payload } ready to POST/PATCH.
export function buildProductPayload(form) {
  const name = form.name.trim();
  const slug = String(form.slug || "").trim();
  const price = form.price === "" ? NaN : Number(form.price);
  const stock = form.count_in_stock === "" ? NaN : Number(form.count_in_stock);

  if (!name) return { error: "Name is required" };
  if (!slug) return { error: "Slug is required — it auto-generates from the name" };
  if (!Number.isFinite(price) || price <= 0) return { error: "Price must be greater than 0" };
  if (!Number.isFinite(stock) || stock < 0) return { error: "Stock quantity cannot be negative" };

  // Optional numerics: empty → null (never ""), otherwise valid non-negative numbers
  const optionalNumber = (value) =>
    value === "" || value === null || value === undefined ? null : Number(value);

  const originalPrice = optionalNumber(form.original_price);
  if (form.original_price !== "" && (!Number.isFinite(originalPrice) || originalPrice < 0)) {
    return { error: "Original price must be a non-negative number" };
  }
  const giValue = optionalNumber(form.gi_value);
  if (form.gi_value !== "" && (!Number.isFinite(giValue) || giValue < 0)) {
    return { error: "GI value must be a non-negative number" };
  }

  const { slugEdited, ...rest } = form;
  return {
    payload: {
      ...rest,
      name,
      slug,
      price,
      count_in_stock: stock,
      original_price: originalPrice,
      gi_value: giValue,
      category_id: form.category_id || null,
    },
  };
}

// Converts a product from the API into the string-based shape ProductForm expects.
export function productToForm(product) {
  const toInput = (value) =>
    value === null || value === undefined ? "" : String(value);
  return {
    name: product.name || "",
    // Legacy rows may have a NULL slug (the old form never sent one) — pre-fill it
    // so editing other fields isn't blocked; regenerate on name change only when empty.
    slug: product.slug || slugify(product.name || ""),
    slugEdited: Boolean(product.slug), // never clobber an existing curated slug
    category_id: product.category_id || "",
    price: toInput(product.price),
    original_price: toInput(product.original_price),
    image: product.image || "",
    short_description: product.short_description || "",
    description: product.description || "",
    flavor: product.flavor || "",
    count_in_stock: toInput(product.count_in_stock),
    net_weight: product.net_weight || "",
    sku: product.sku || "",
    gi_value: toInput(product.gi_value),
    is_low_gi: !!product.is_low_gi,
    is_gluten_free: !!product.is_gluten_free,
    is_vegan: !!product.is_vegan,
    is_featured: !!product.is_featured,
  };
}
