export const EMPTY_PRODUCT = {
  name: "",
  slug: "",
  slugEdited: false, // once the admin manually edits the slug, stop auto-syncing it
  category_id: "",
  price: "",
  original_price: "",
  image: "",
  short_description: "",
  description: "",
  flavor: "",
  count_in_stock: "",
  net_weight: "",
  sku: "",
  gi_value: "",
  is_low_gi: false,
  is_gluten_free: false,
  is_vegan: false,
  is_featured: false,
};

// Field definitions for the "Add Product" form, driving both layout and state keys.
export const PRODUCT_FORM_FIELDS = [
  { key: "name", label: "Name", type: "text", required: true, span: 2 },
  { key: "slug", label: "Slug", type: "text", required: true, span: 2, placeholder: "auto-generated-from-name" },
  { key: "sku", label: "Product Code", type: "text", placeholder: "e.g., WIN-ONION-50G" },
  { key: "flavor", label: "Flavor", type: "text", placeholder: "e.g., Onion" },
  { key: "price", label: "Price (₹)", type: "number", step: "0.01", min: "0.01", required: true },
  { key: "original_price", label: "Original Price (₹)", type: "number", step: "0.01", min: "0" },
  { key: "count_in_stock", label: "Stock Quantity", type: "number", min: "0", required: true },
  { key: "net_weight", label: "Net Weight", type: "text", placeholder: "e.g., 50g or 100g" },
  { key: "gi_value", label: "GI Value", type: "number", min: "0", placeholder: "e.g., 55" },
  { key: "image", label: "Image Path", type: "text", span: 2, placeholder: "/images/product-onion.jpg" },
  { key: "short_description", label: "Short Description", type: "text", span: 2, placeholder: "Brief product tagline" },
];

// Checkbox fields for product attributes
export const CHECKBOX_FIELDS = [
  { key: "is_low_gi", label: "Low GI" },
  { key: "is_gluten_free", label: "Gluten Free" },
  { key: "is_vegan", label: "Vegan" },
  { key: "is_featured", label: "Featured Product" },
];

export const PRODUCTS_PAGE_SIZE = 50;
