import { FiArrowRight, FiShield, FiTruck, FiPackage, FiTag } from "react-icons/fi";
import styles from "./CartPage.module.css";

export function CartSummary({
  promo,
  promoApplied,
  promoCode,
  promoLoading,
  onPromoChange,
  onApplyPromo,
  onRemovePromo,
  totalBundles,
  regularPrice,
  bonusPackets,
  bundleDiscount,
  couponDiscount,
  shipping,
  total,
  onCheckout,
}) {
  return (
    <div className={styles.summaryCard}>
      <h3>Order Summary</h3>
      <div className="gold-divider" style={{ margin: "12px 0 20px" }} />

      {/* Promo */}
      <div className={styles.promoSection}>
        <div className={styles.promoRow}>
          <FiTag />
          <input
            type="text"
            placeholder="Promo code"
            value={promoApplied ? promoCode : promo}
            onChange={onPromoChange}
            disabled={promoApplied}
            className={styles.promoInput}
          />
          {!promoApplied ? (
            <button
              className={styles.promoBtn}
              onClick={onApplyPromo}
              disabled={promoLoading || !promo.trim()}
            >
              {promoLoading ? "..." : "Apply"}
            </button>
          ) : (
            <button className={styles.promoRemove} onClick={onRemovePromo}>Remove</button>
          )}
        </div>
        {promoApplied && <p className={styles.promoSuccess}>✓ {(promoCode || promo).toUpperCase()} applied</p>}
      </div>

      {/* Breakdown */}
      <div className={styles.breakdown}>
        <div className={styles.bRow}>
          <span>{totalBundles} {totalBundles === 1 ? "Bundle" : "Bundles"} × ₹384</span>
          <span>₹{regularPrice.toFixed(2)}</span>
        </div>
        {bonusPackets > 0 && (
          <div className={styles.bRow}>
            <span>Bonus packets</span>
            <span>{bonusPackets} FREE</span>
          </div>
        )}
        {bundleDiscount > 0 && (
          <div className={`${styles.bRow} ${styles.bDiscount}`}>
            <span>Bundle discount</span>
            <span>−₹{bundleDiscount.toFixed(2)}</span>
          </div>
        )}
        {promoApplied && <div className={`${styles.bRow} ${styles.bDiscount}`}><span>Coupon discount</span><span>−₹{couponDiscount.toFixed(2)}</span></div>}
        <div className={styles.bRow}><span>Shipping</span><span className={shipping === 0 ? styles.free : ""}>{shipping === 0 ? "FREE" : `₹${shipping}`}</span></div>
      </div>

      <div className={styles.totalRow}>
        <span>Total <small style={{ fontWeight: 400, opacity: 0.7 }}>(GST included)</small></span>
        <span>₹{total.toFixed(2)}</span>
      </div>

      <button className={styles.checkoutBtn} onClick={onCheckout}>
        Proceed to Checkout <FiArrowRight />
      </button>

      <div className={styles.trustRow}>
        <span><FiShield /> Secure Payment</span>
        <span><FiTruck /> Pan India Delivery</span>
        <span><FiPackage /> Easy Returns</span>
      </div>
    </div>
  );
}
