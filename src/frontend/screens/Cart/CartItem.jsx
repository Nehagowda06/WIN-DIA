import Link from "next/link";
import { motion } from "framer-motion";
import { FiTrash2, FiPlus, FiMinus, FiHeart } from "react-icons/fi";
import { getCartItemKey } from "@/src/frontend/redux/slices/cartSlice";
import { flavorLabel } from "@/src/frontend/lib/comboFlavors";
import styles from "./CartPage.module.css";

export function CartItem({ item, perBundle, onQty, onRemove, onSaveLater }) {
  const key = getCartItemKey(item);
  const productId = item._id || item.id;
  const comboParts = item.flavorSelections
    ? Object.entries(item.flavorSelections).filter(([, count]) => count > 0)
    : [];

  return (
    <motion.div
      key={key}
      className={styles.item}
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -40, height: 0, marginBottom: 0 }}
      layout
    >
      <Link href={`/product/${productId}`} className={styles.itemImg}>
        <img src={item.image || "/images/product-methi.jpg"} alt={item.name} />
      </Link>

      <div className={styles.itemInfo}>
        <Link href={`/product/${productId}`} className={styles.itemName}>{item.name}</Link>
        {item.flavor && <p className={styles.itemFlavor}>{item.flavor}</p>}
        {comboParts.length > 0 && (
          <p className={styles.itemFlavor}>
            {comboParts.map(([id, count]) => `${flavorLabel(id)} ×${count}`).join(", ")}
          </p>
        )}
        <p className={styles.itemWeight}>6 packets per bundle</p>

        <div className={styles.itemBadges}>
          {item.isLowGI && <span className={styles.badge}>Low GI</span>}
          {item.isGlutenFree && <span className={styles.badge}>Gut Healthy</span>}
          {item.isVegan && <span className={styles.badge}>Vegan</span>}
        </div>

        <div className={styles.itemPriceRow}>
          <span className={styles.itemPrice}>₹{perBundle.toFixed(0)}</span>
          <span className={styles.itemOriginal} style={{ textDecoration: "none" }}>per bundle</span>
        </div>

        <div className={styles.itemActions}>
          <button className={styles.saveLaterBtn} onClick={() => onSaveLater(item)}>
            <FiHeart /> Save for later
          </button>
        </div>
      </div>

      <div className={styles.itemRight}>
        <div className={styles.qtyControl}>
          <button onClick={() => onQty(key, -1, item.qty, item.countInStock)} aria-label="Decrease quantity"><FiMinus /></button>
          <span>{item.qty}</span>
          <button onClick={() => onQty(key, 1, item.qty, item.countInStock)} aria-label="Increase quantity"><FiPlus /></button>
        </div>
        <p className={styles.itemTotal}>{item.qty} {item.qty === 1 ? "bundle" : "bundles"}</p>
        <button className={styles.removeBtn} onClick={() => onRemove(item)} aria-label="Remove"><FiTrash2 /></button>
      </div>
    </motion.div>
  );
}
