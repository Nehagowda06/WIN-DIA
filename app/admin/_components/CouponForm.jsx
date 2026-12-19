import styles from "../admin.module.css";

export function CouponForm({ form, setForm, onSave, submitLabel = "Create Coupon" }) {
  return (
    <form className={`${styles.panel} ${styles.form}`} onSubmit={onSave}>
      <div className={styles.formGrid}>
        <label className={styles.field}>
          Code
          <input
            type="text"
            className={styles.input}
            value={form.code || ""}
            onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
            placeholder="WINDIA10"
            required
          />
        </label>

        <label className={styles.field}>
          Discount Type
          <select
            className={styles.select}
            value={form.discount_type || "percentage"}
            onChange={(e) => setForm({ ...form, discount_type: e.target.value })}
            required
          >
            <option value="percentage">Percentage (%)</option>
            <option value="fixed">Fixed Amount (₹)</option>
          </select>
        </label>

        <label className={styles.field}>
          {form.discount_type === "percentage" ? "Discount %" : "Discount Amount ₹"}
          <input
            type="number"
            className={styles.input}
            min="1"
            max={form.discount_type === "percentage" ? "100" : undefined}
            step={form.discount_type === "percentage" ? "1" : "0.01"}
            value={form.discount_value || ""}
            onChange={(e) => setForm({ ...form, discount_value: e.target.value })}
            placeholder={form.discount_type === "percentage" ? "10" : "50"}
            required
          />
        </label>

        <label className={styles.field}>
          Min Order Amount ₹
          <input
            type="number"
            className={styles.input}
            value={form.min_order_amount || ""}
            onChange={(e) => setForm({ ...form, min_order_amount: e.target.value })}
            placeholder="Optional"
          />
        </label>

        <label className={styles.field}>
          Max Discount ₹
          <input
            type="number"
            className={styles.input}
            value={form.max_discount_amount || ""}
            onChange={(e) => setForm({ ...form, max_discount_amount: e.target.value })}
            placeholder="Optional"
          />
        </label>

        <label className={styles.field}>
          Usage Limit
          <input
            type="number"
            className={styles.input}
            value={form.usage_limit || ""}
            onChange={(e) => setForm({ ...form, usage_limit: e.target.value })}
            placeholder="Optional"
          />
        </label>

        <label className={styles.field}>
          Starts At
          <input
            type="datetime-local"
            className={styles.input}
            value={form.starts_at || ""}
            onChange={(e) => setForm({ ...form, starts_at: e.target.value })}
          />
        </label>

        <label className={styles.field}>
          Expires At
          <input
            type="datetime-local"
            className={styles.input}
            value={form.expires_at || ""}
            onChange={(e) => setForm({ ...form, expires_at: e.target.value })}
          />
        </label>

        <label className={styles.field} style={{ gridColumn: "1 / -1" }}>
          Description
          <input
            type="text"
            className={styles.input}
            value={form.description || ""}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Optional description"
          />
        </label>
      </div>
      <button className={styles.button} style={{ marginTop: 14 }} type="submit">
        {submitLabel}
      </button>
    </form>
  );
}
