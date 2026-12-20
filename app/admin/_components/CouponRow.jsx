import styles from "../admin.module.css";
import { formatMinOrder, formatUsage, formatExpiry } from "../_lib/couponUtils";

export function CouponRow({ coupon, onToggle, onEdit, onDelete }) {
  const discountDisplay = coupon.discount_type === "percentage"
    ? `${coupon.discount_value}%`
    : `₹${coupon.discount_value}`;

  return (
    <tr>
      <td>
        <strong>{coupon.code}</strong>
        {coupon.description && (
          <div style={{ fontSize: "12px", color: "var(--coco-light)", marginTop: "2px" }}>
            {coupon.description}
          </div>
        )}
      </td>
      <td>{discountDisplay}</td>
      <td>{formatMinOrder(coupon.min_order_amount)}</td>
      <td>{formatUsage(coupon.used_count, coupon.usage_limit)}</td>
      <td>{formatExpiry(coupon.expires_at)}</td>
      <td>
        <button
          className={`${styles.button} ${styles.buttonSecondary}`}
          onClick={() => onToggle(coupon)}
        >
          {coupon.is_active ? "Active" : "Inactive"}
        </button>
      </td>
      <td>
        <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
          <button
            className={`${styles.button} ${styles.buttonSecondary}`}
            style={{ fontSize: "13px", padding: "6px 12px", minHeight: "32px" }}
            onClick={() => onEdit(coupon)}
          >
            Edit
          </button>
          <button
            className={`${styles.button} ${styles.buttonSecondary}`}
            style={{ fontSize: "13px", padding: "6px 12px", minHeight: "32px" }}
            onClick={() => onDelete(coupon)}
          >
            Delete
          </button>
        </div>
      </td>
    </tr>
  );
}
