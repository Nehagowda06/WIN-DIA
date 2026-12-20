import { FiCreditCard, FiClock } from "react-icons/fi";
import styles from "./OrderConfirmationPage.module.css";

export function OrderSummary({ order }) {
  return (
    <>
      <div className={styles.breakdown}>
        <div className={styles.bRow}><span>Items</span><span>₹{order.items_price?.toFixed(2)}</span></div>
        {order.discount_price > 0 && <div className={`${styles.bRow} ${styles.bGreen}`}><span>Discount</span><span>−₹{order.discount_price?.toFixed(2)}</span></div>}
        <div className={styles.bRow}><span>Shipping</span><span className={order.shipping_price === 0 ? styles.free : ""}>{order.shipping_price === 0 ? "FREE" : `₹${order.shipping_price?.toFixed(2)}`}</span></div>
        {/* Older orders placed before GST was deactivated may still have a non-zero tax_price on record. */}
        {order.tax_price > 0 && <div className={styles.bRow}><span>Tax</span><span>₹{order.tax_price?.toFixed(2)}</span></div>}
      </div>

      <div className={styles.totalRow}>
        <span>
          {order.order_status === 'cancelled'
            ? 'Order Total'
            : order.payment_method === 'cod' && order.payment_status === 'cod_pending'
            ? 'Total Amount'
            : 'Total Paid'
          } <small style={{ fontWeight: 400, opacity: 0.7 }}>(GST included)</small>
        </span>
        <span>₹{order.total_price?.toFixed(2)}</span>
      </div>

      {/* Show cancellation notice in order summary */}
      {order.order_status === 'cancelled' && (
        <div style={{
          padding: "12px",
          marginTop: "12px",
          background: "#fef2f2",
          border: "1px solid #ef4444",
          borderRadius: "8px",
          fontSize: "13px",
          color: "#dc2626",
          textAlign: "center",
        }}>
          <strong>Order Cancelled</strong>
          {order.payment_status === 'refunded' && (
            <><br /><span style={{ color: "#059669" }}>Refund: ₹{order.total_price?.toFixed(2)}</span></>
          )}
          {order.payment_status === 'refund_initiated' && (
            <><br /><span style={{ color: "#f59e0b" }}>Refund Processing</span></>
          )}
          {order.payment_status === 'failed' && order.payment_method === 'cod' && (
            <><br /><span style={{ color: "#6b7280" }}>No payment collected</span></>
          )}
        </div>
      )}

      {/* Payment info */}
      <div className={styles.payInfo}>
        <FiCreditCard />
        <div>
          <p className={styles.payLabel}>Payment</p>
          <p className={styles.payValue}>
            {order.payment_method === "cod" ? "Cash on Delivery" : "Paid Online"}
            {" · "}
            <span className={`${styles.payStatus} ${
              order.payment_status === "paid" || order.payment_status === "cod_collected"
                ? styles.payPaid
                : order.payment_status === "cod_pending"
                ? styles.payPending
                : order.payment_status === "refund_initiated"
                ? styles.payPending
                : order.payment_status === "refunded"
                ? styles.payPaid
                : styles.payPending
            }`}>
              {order.payment_status === "paid" || order.payment_status === "cod_collected"
                ? "Paid"
                : order.payment_status === "cod_pending"
                ? "Pending"
                : order.payment_status === "refund_initiated"
                ? "Refund Processing"
                : order.payment_status === "refunded"
                ? "Refunded"
                : "Pending"}
            </span>
          </p>
        </div>
      </div>

      {/* ETA - only show if order is not cancelled */}
      {order.order_status !== 'cancelled' && (
        <div className={styles.etaBox}>
          <FiClock />
          <div>
            <p className={styles.etaLabel}>Estimated Delivery</p>
            <p className={styles.etaValue}>
              {(() => {
                const d = new Date();
                d.setDate(d.getDate() + 5);
                return d.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" });
              })()}
            </p>
          </div>
        </div>
      )}
    </>
  );
}
