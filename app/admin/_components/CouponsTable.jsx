import styles from "../admin.module.css";
import { CouponRow } from "./CouponRow";

export function CouponsTable({ coupons, loading, onToggle, onEdit, onDelete }) {
  if (loading) return <div className={styles.empty}>Loading coupons...</div>;

  return (
    <div className={styles.tableWrap}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th>Code</th>
            <th>Discount</th>
            <th>Min Order</th>
            <th>Used</th>
            <th>Expires</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {coupons.map((coupon) => (
            <CouponRow
              key={coupon.id}
              coupon={coupon}
              onToggle={onToggle}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          ))}
          {!coupons.length && (
            <tr>
              <td colSpan="7">No coupons found.</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
