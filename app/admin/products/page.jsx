"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { useAuth } from "@/src/frontend/hooks/useAuth";
import styles from "../admin.module.css";
import Pagination from "../Pagination";

const EMPTY_PRODUCT = {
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

// URL-safe slug: lowercase, alphanumeric runs collapsed to single hyphens
const slugify = (value) =>
  String(value).toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

// Shared validation + coercion for the Add/Edit product form.
// Returns { error } for bad input, or { payload } ready to POST/PATCH.
function buildProductPayload(form) {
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
function productToForm(product) {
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

// Field definitions for the "Add Product" form, driving both layout and state keys.
const PRODUCT_FORM_FIELDS = [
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
const CHECKBOX_FIELDS = [
  { key: "is_low_gi", label: "Low GI" },
  { key: "is_gluten_free", label: "Gluten Free" },
  { key: "is_vegan", label: "Vegan" },
  { key: "is_featured", label: "Featured Product" },
];

// ---- Data hook: encapsulates all product API calls (list / create / update) ----
const PAGE_SIZE = 50;

function useAdminProducts() {
  const { authFetch } = useAuth();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState({ total: 0, totalPages: 1 });
  const requestSeq = useRef(0);

  const loadProducts = useCallback(() => {
    const reqId = ++requestSeq.current;
    setLoading(true);
    authFetch(`/api/admin/products?page=${page}&limit=${PAGE_SIZE}`)
      .then((res) => res.json())
      .then((data) => {
        if (reqId !== requestSeq.current) return; // stale response — ignore
        if (data.success) {
          const items = data.data?.items || data.products || data.data || [];
          setProducts(Array.isArray(items) ? items : []);
          setMeta({
            total: data.data?.total ?? (Array.isArray(items) ? items.length : 0),
            totalPages: data.data?.totalPages ?? 1,
          });
        } else {
          toast.error(data.error || "Could not load products");
        }
      })
      .finally(() => {
        if (reqId === requestSeq.current) setLoading(false);
      });
  }, [authFetch, page]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const createProduct = useCallback(
    async (form) => {
      const res = await authFetch("/api/admin/products", {
        method: "POST",
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!data.success) {
        toast.error(data.error || "Could not save product");
        return false;
      }
      toast.success("Product added");
      loadProducts();
      return true;
    },
    [authFetch, loadProducts]
  );

  const updateProduct = useCallback(
    async (product, patch) => {
      // Optimistic update: apply immediately, keep the pre-request (server) state
      // as the rollback target in case the save fails.
      setProducts((prev) =>
        prev.map((p) => (p.id === product.id ? { ...p, ...patch } : p))
      );
      try {
        const res = await authFetch(`/api/admin/products/${product.id}`, {
          method: "PATCH",
          body: JSON.stringify(patch),
        });
        const data = await res.json().catch(() => null);
        if (!res.ok || !data?.success) {
          // Roll back to the previous server values on a failed save
          setProducts((prev) => prev.map((p) => (p.id === product.id ? product : p)));
          toast.error(data?.error || "Could not update product");
          return false;
        }
        loadProducts();
        return true;
      } catch {
        // Network failure — roll back and tell the user
        setProducts((prev) => prev.map((p) => (p.id === product.id ? product : p)));
        toast.error("Could not update product — check your connection");
        return false;
      }
    },
    [authFetch, loadProducts]
  );

  const deleteProduct = useCallback(
    async (product) => {
      try {
        const res = await authFetch(`/api/admin/products/${product.id}`, {
          method: "DELETE",
        });
        const data = await res.json().catch(() => null);
        if (!res.ok || !data?.success) {
          toast.error(data?.error || "Could not delete product");
          return false;
        }
        toast.success("Product deleted");
        loadProducts();
        return true;
      } catch {
        toast.error("Could not delete product — check your connection");
        return false;
      }
    },
    [authFetch, loadProducts]
  );

  return { products, loading, page, total: meta.total, totalPages: meta.totalPages, setPage, createProduct, updateProduct, deleteProduct };
}

// ---- Add/Edit Product form (reused by the Edit modal) ----
function ProductForm({ form, onChange, onSubmit, submitLabel = "Save Product" }) {
  const setField = (key) => (e) => onChange({ ...form, [key]: e.target.value });
  const setCheckbox = (key) => (e) => onChange({ ...form, [key]: e.target.checked });
  const [categories, setCategories] = useState([]);

  // Categories for the dropdown (public endpoint, no auth needed)
  useEffect(() => {
    fetch("/api/categories")
      .then((res) => res.json())
      .then((data) => {
        const items = data.data?.items || (Array.isArray(data.data) ? data.data : []);
        setCategories(Array.isArray(items) ? items : []);
      })
      .catch(() => setCategories([]));
  }, []);

  // Slug auto-generates from the name until the admin edits it manually.
  const handleNameChange = (e) => {
    const name = e.target.value;
    const slug = form.slugEdited ? form.slug : slugify(name);
    onChange({ ...form, name, slug });
  };
  const handleSlugChange = (e) => {
    onChange({ ...form, slug: e.target.value, slugEdited: true });
  };

  return (
    <form className={`${styles.panel} ${styles.form}`} onSubmit={onSubmit}>
      <div className={styles.formGrid}>
        {PRODUCT_FORM_FIELDS.map(({ key, label, type, required, span, placeholder, step, min }) => (
          <label key={key} className={`${styles.field} ${span ? styles[`span${span}`] : ""}`}>
            {label}
            <input
              className={styles.input}
              type={type}
              step={step}
              min={min}
              value={form[key]}
              onChange={
                key === "name" ? handleNameChange :
                key === "slug" ? handleSlugChange :
                setField(key)
              }
              required={required}
              placeholder={placeholder}
            />
          </label>
        ))}

        {/* Category dropdown — options loaded from /api/categories */}
        <label className={styles.field}>
          Category
          <select
            className={styles.input}
            value={form.category_id}
            onChange={setField("category_id")}
          >
            <option value="">No category</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </label>
        
        {/* Checkboxes for product attributes */}
        <div className={styles.span4} style={{ display: "flex", gap: "20px", alignItems: "center", padding: "10px 0" }}>
          {CHECKBOX_FIELDS.map(({ key, label }) => (
            <label key={key} style={{ display: "flex", alignItems: "center", gap: "6px", cursor: "pointer" }}>
              <input
                type="checkbox"
                checked={form[key]}
                onChange={setCheckbox(key)}
                style={{ width: "18px", height: "18px", cursor: "pointer" }}
              />
              <span style={{ fontSize: "14px", fontWeight: 600 }}>{label}</span>
            </label>
          ))}
        </div>
        
        <label className={`${styles.field} ${styles.span4}`}>
          Description
          <textarea
            className={styles.textarea}
            rows={4}
            value={form.description}
            onChange={setField("description")}
            placeholder="Detailed product description"
          />
        </label>
      </div>
      <button className={styles.button} style={{ marginTop: 14 }} type="submit">
        {submitLabel}
      </button>
    </form>
  );
}

// ---- Products table row ----
function ProductRow({ product, onUpdate, onEdit, onDelete }) {
  const isInactive = product.is_active === false;

  // Controlled inputs so a failed save can roll the UI back to the real DB value.
  const [price, setPrice] = useState(String(product.price ?? 0));
  const [stock, setStock] = useState(String(product.count_in_stock ?? 0));

  // Re-sync with server state (initial load, rollback after a failed save, reload)
  useEffect(() => {
    setPrice(String(product.price ?? 0));
  }, [product.price]);
  useEffect(() => {
    setStock(String(product.count_in_stock ?? 0));
  }, [product.count_in_stock]);

  // Dirty check: skip the request entirely when nothing changed on blur.
  const handlePriceBlur = () => {
    const newValue = Number(price);
    if (!Number.isFinite(newValue) || newValue <= 0) {
      toast.error("Price must be greater than 0");
      setPrice(String(product.price ?? 0)); // revert — no request sent
      return;
    }
    if (newValue === Number(product.price)) return; // unchanged → zero requests
    onUpdate(product, { price: newValue });
  };

  const handleStockBlur = () => {
    const newValue = Number(stock);
    if (!Number.isFinite(newValue) || newValue < 0) {
      toast.error("Stock quantity cannot be negative");
      setStock(String(product.count_in_stock ?? 0)); // revert — no request sent
      return;
    }
    if (newValue === Number(product.count_in_stock)) return; // unchanged → zero requests
    onUpdate(product, { count_in_stock: newValue });
  };

  return (
    <tr>
      <td style={{ fontWeight: 600 }}>{product.name}</td>
      <td style={{ fontSize: "13px", color: "var(--coco-light)" }}>{product.flavor || "—"}</td>
      <td style={{ fontSize: "13px", color: "var(--coco-light)" }}>{product.sku || "—"}</td>
      <td>
        <input
          className={styles.input}
          style={{ width: 90 }}
          type="number"
          step="0.01"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          onBlur={handlePriceBlur}
        />
      </td>
      <td>
        <input
          className={styles.input}
          style={{ width: 80 }}
          type="number"
          value={stock}
          onChange={(e) => setStock(e.target.value)}
          onBlur={handleStockBlur}
        />
      </td>
      <td style={{ textAlign: "center" }}>
        {product.is_featured ? (
          <span className={styles.badge} style={{ padding: "4px 8px", fontSize: "14px", background: "var(--gold)", color: "var(--coco)" }}>★</span>
        ) : (
          <span style={{ color: "var(--coco-faint)" }}>—</span>
        )}
      </td>
      <td>
        <span className={styles.status}>{isInactive ? "inactive" : "active"}</span>
      </td>
      <td>
        <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
          <button
            className={`${styles.button} ${styles.buttonSecondary}`}
            style={{ fontSize: "13px", padding: "6px 12px", minHeight: "32px" }}
            onClick={() => onEdit(product)}
          >
            Edit
          </button>
          <button
            className={`${styles.button} ${styles.buttonSecondary}`}
            style={{ fontSize: "13px", padding: "6px 12px", minHeight: "32px" }}
            onClick={() => onDelete(product)}
          >
            Delete
          </button>
          <button
            className={`${styles.button} ${styles.buttonSecondary}`}
            style={{ fontSize: "13px", padding: "6px 12px", minHeight: "32px" }}
            onClick={() => onUpdate(product, { is_active: isInactive })}
          >
            {isInactive ? "Activate" : "Deactivate"}
          </button>
        </div>
      </td>
    </tr>
  );
}

// ---- Products table ----
function ProductsTable({ products, loading, onUpdate, onEdit, onDelete }) {
  if (loading) return <div className={styles.empty}>Loading products...</div>;

  return (
    <div className={styles.tableWrap}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th>Name</th>
            <th>Flavor</th>
            <th>SKU</th>
            <th>Price</th>
            <th>Stock</th>
            <th>Featured</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {products.map((product) => (
            <ProductRow key={product.id} product={product} onUpdate={onUpdate} onEdit={onEdit} onDelete={onDelete} />
          ))}
          {!products.length && (
            <tr>
              <td colSpan="8">No products found.</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

// ---- Page ----
export default function AdminProductsPage() {
  const { products, loading, page, total, totalPages, setPage, createProduct, updateProduct, deleteProduct } = useAdminProducts();
  const [form, setForm] = useState(EMPTY_PRODUCT);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null); // product open in the Edit modal
  const [editForm, setEditForm] = useState(EMPTY_PRODUCT);

  const handleSubmit = async (e) => {
    e.preventDefault();

    const { error, payload } = buildProductPayload(form);
    if (error) return toast.error(error);

    const ok = await createProduct(payload);
    if (ok) {
      setForm(EMPTY_PRODUCT);
      setShowForm(false);
    }
  };

  const openEdit = (product) => {
    setEditing(product);
    setEditForm(productToForm(product));
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();

    const { error, payload } = buildProductPayload(editForm);
    if (error) return toast.error(error);

    const ok = await updateProduct(editing, payload);
    if (ok) {
      toast.success("Product updated");
      setEditing(null);
    }
  };

  const handleDelete = async (product) => {
    if (!window.confirm(`Delete "${product.name}"? This cannot be undone.`)) return;
    await deleteProduct(product);
  };

  return (
    <>
      <div className={styles.toolbar}>
        <div>
          <h1 className={styles.topTitle}>Products</h1>
          <p className={styles.muted}>Add products, update stock, and hide/show products.</p>
        </div>
        <button className={styles.button} onClick={() => setShowForm((value) => !value)}>
          {showForm ? "Close" : "+ Add Product"}
        </button>
      </div>

      {showForm && <ProductForm form={form} onChange={setForm} onSubmit={handleSubmit} />}

      <section className={styles.panel}>
        <ProductsTable
          products={products}
          loading={loading}
          onUpdate={updateProduct}
          onEdit={openEdit}
          onDelete={handleDelete}
        />
        <Pagination
          page={page}
          totalPages={totalPages}
          total={total}
          pageSize={PAGE_SIZE}
          itemCount={products.length}
          onPageChange={setPage}
        />
      </section>

      {/* Edit modal — reuses the validated Add Product form fields */}
      {editing && (
        <div className={styles.modal} onClick={() => setEditing(null)}>
          <div
            className={styles.modalContent}
            style={{ maxWidth: 760 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className={styles.modalHeader}>
              <h2>Edit Product</h2>
              <button className={styles.closeBtn} onClick={() => setEditing(null)}>
                ✕
              </button>
            </div>
            <div style={{ padding: 20, overflowY: "auto" }}>
              <ProductForm
                form={editForm}
                onChange={setEditForm}
                onSubmit={handleEditSubmit}
                submitLabel="Save Changes"
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}