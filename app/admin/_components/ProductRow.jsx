import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import styles from "../admin.module.css";

// ---- Products table row ----
export function ProductRow({ product, onUpdate, onEdit, onDelete }) {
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
