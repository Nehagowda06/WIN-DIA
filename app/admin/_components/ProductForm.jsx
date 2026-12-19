import { useEffect, useState } from "react";
import styles from "../admin.module.css";
import { PRODUCT_FORM_FIELDS, CHECKBOX_FIELDS, EMPTY_PRODUCT } from "../_lib/productConstants";
import { slugify } from "../_lib/productUtils";

// ---- Add/Edit Product form (reused by the Edit modal) ----
export function ProductForm({ form, onChange, onSubmit, submitLabel = "Save Product" }) {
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
