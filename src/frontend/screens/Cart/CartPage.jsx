
"use client";

import { useState, useEffect, useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  FiShoppingCart, FiArrowRight, FiArrowLeft, FiTruck
} from "react-icons/fi";
import toast from "react-hot-toast";

import {
  removeFromCart,
  updateQuantity,
  addToCart,
  setPromoApplied as setPromoAppliedAction,
  setPromoCode as setPromoCodeAction,
  getCartItemKey,
  MAX_BUNDLES_PER_ITEM,
} from "@/src/frontend/redux/slices/cartSlice";

import { calculateOrderBundlePricing } from "@/src/frontend/lib/pricing";
import { addToWishlist } from "@/src/frontend/redux/slices/wishlistSlice";

import { CartItem } from "./CartItem";
import { CartSummary } from "./CartSummary";
import { trackInitiateCheckout } from "@/src/frontend/lib/tracking/events";

import styles from "./CartPage.module.css";

const FREE_THRESHOLD = 0; // Free delivery always — no threshold needed

export default function CartPage() {
  const dispatch = useDispatch();
  const router = useRouter();

  const { cartItems, promoApplied, promoCode } = useSelector(
    (s) => s.cart
  );

  const { wishlistItems } = useSelector((s) => s.wishlist);

  const [mounted, setMounted] = useState(false);

  // The applied/not-applied state lives in Redux so the checkout page sees it.
  const [promo, setPromo] = useState(promoApplied ? promoCode : "");
  const [promoLoading, setPromoLoading] = useState(false);

  useEffect(() => {
    // Cart is hydrated by the Persistence component in providers.jsx (user-scoped).
    // No need to re-hydrate from localStorage here.
    setMounted(true);
  }, []);

  // The offer is determined ONCE from the total bundle count across the whole
  // cart (never per flavour) using the same source of truth as the backend.
  const orderPricing = calculateOrderBundlePricing(
    cartItems.map((i) => i.qty)
  );

  const {
    totalBundles,
    regularPrice,
    discount: bundleDiscount,
    subtotal,
    bonusPackets,
  } = orderPricing;

  // Effective price per bundle at the current tier (same for every flavour)
  const perBundle = orderPricing.unitPrice;

  const couponDiscount = promoApplied ? subtotal * 0.1 : 0;
  const shipping = 0; // FREE DELIVERY — always ₹0

  // GST is deactivated: no separate tax line is added.
  // Price shown already includes GST rather than adding it on top.
  const total = subtotal - couponDiscount + shipping;

  const progress = 100;
  const remaining = 0;

  // `stock` is the product's count in PACKETS; each bundle is 6 packets.
  const handleQty = useCallback(
    (key, delta, curr, stock) => {
      const n = curr + delta;

      if (n < 1) return;

      const maxBundles = Math.min(
        MAX_BUNDLES_PER_ITEM,
        Number.isFinite(stock)
          ? Math.floor(stock / 6)
          : MAX_BUNDLES_PER_ITEM
      );

      if (n > maxBundles) {
        toast.error(
          maxBundles >= MAX_BUNDLES_PER_ITEM
            ? `Maximum ${MAX_BUNDLES_PER_ITEM} bundles per item`
            : `Only ${maxBundles} bundle${maxBundles === 1 ? "" : "s"} in stock`
        );
        return;
      }

      dispatch(updateQuantity({ id: key, qty: n }));
    },
    [dispatch]
  );

  const handleRemove = (item) => {
    const key = getCartItemKey(item);

    dispatch(removeFromCart(key));

    toast(
      (t) => (
        <span className={styles.undoToast}>
          <span>
            Removed <strong>{item.name}</strong>
          </span>

          <button
            onClick={() => {
              dispatch(addToCart(item, item.qty));
              toast.dismiss(t.id);
            }}
          >
            Undo
          </button>
        </span>
      ),
      { duration: 4000 }
    );
  };

  const handleSaveLater = (item) => {
    dispatch(removeFromCart(getCartItemKey(item)));

    if (
      !wishlistItems.some(
        (w) => (w._id || w.id) === (item._id || item.id)
      )
    ) {
      dispatch(addToWishlist(item));
      toast.success("Saved to wishlist");
    } else {
      toast("Removed from cart");
    }
  };

  const handleApplyPromo = async () => {
    if (!promo.trim()) {
      toast.error("Please enter a promo code");
      return;
    }

    setPromoLoading(true);

    try {
      const res = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          code: promo.trim(),
          cart_total: subtotal,
        }),
      });

      const data = await res.json();

      if (data.success) {
        dispatch(setPromoAppliedAction(true));
        dispatch(setPromoCodeAction(promo.trim()));

        toast.success(
          `Promo applied! You saved ₹${Number(
            data.data?.discount_amount || 0
          ).toFixed(0)}`
        );
      } else {
        toast.error(data.error || "Invalid promo code");
      }
    } catch {
      toast.error("Failed to apply promo code");
    } finally {
      setPromoLoading(false);
    }
  };

  const handleRemovePromo = () => {
    setPromo("");
    dispatch(setPromoAppliedAction(false));
    dispatch(setPromoCodeAction(""));
  };

  const handleCheckout = () => {
    if (!cartItems.length) return;

    // Track checkout initiation on the actual checkout button click.
    trackInitiateCheckout(cartItems);

    router.push("/checkout");
  };

  if (!mounted) {
    return (
      <div className={styles.skeleton}>
        <div className={styles.skeletonBar} />
        <div className={styles.skeletonBar} />
      </div>
    );
  }

  if (!cartItems.length) {
    return (
      <div className={styles.emptyWrap}>
        <motion.div
          className={styles.emptyCard}
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div className={styles.emptyIcon}>
            <FiShoppingCart />
          </div>

          <h2>Your cart is empty</h2>

          <p>Explore our premium Thins collection</p>

          <Link href="/shop" className={styles.shopBtn}>
            Explore Shop <FiArrowRight />
          </Link>
        </motion.div>
      </div>
    );
  }

  return (
    <div className={styles.page}>

      {/* ── Header ── */}
      <div className={styles.header}>
        <div className="container">
          <div className={styles.headerInner}>
            <Link href="/shop" className={styles.backLink}>
              <FiArrowLeft /> Continue Shopping
            </Link>

            <div className={styles.headerTitle}>
              <h1>
                Your <span className="gold-text">Cart</span>
              </h1>

              <span className={styles.itemCount}>
                {cartItems.length} item
                {cartItems.length !== 1 ? "s" : ""}
              </span>
            </div>
          </div>

          {/* Free shipping bar */}
          <div className={styles.shippingBar}>
            {remaining > 0 ? (
              <>
                <p className={styles.shippingText}>
                  <FiTruck /> Add{" "}
                  <strong>₹{remaining.toFixed(0)}</strong> more for free
                  shipping
                </p>

                <div className={styles.progressTrack}>
                  <motion.div
                    className={styles.progressFill}
                    initial={{ width: 0 }}
                    animate={{ width: `${progress}%` }}
                    transition={{
                      duration: 0.7,
                      ease: "easeOut",
                    }}
                  />
                </div>
              </>
            ) : (
              <p className={styles.shippingFree}>
                <FiTruck /> You have unlocked{" "}
                <strong>free shipping!</strong>
              </p>
            )}
          </div>
        </div>
      </div>

      {/* ── Body ── */}
      <div className="container">
        <div className={styles.layout}>

          {/* Items */}
          <div className={styles.itemsCol}>
            <AnimatePresence>
              {cartItems.map((item) => (
                <CartItem
                  key={getCartItemKey(item)}
                  item={item}
                  perBundle={perBundle}
                  onQty={handleQty}
                  onRemove={handleRemove}
                  onSaveLater={handleSaveLater}
                />
              ))}
            </AnimatePresence>
          </div>

          {/* Summary */}
          <div className={styles.summaryCol}>
            <CartSummary
              promo={promo}
              promoApplied={promoApplied}
              promoCode={promoCode}
              promoLoading={promoLoading}
              onPromoChange={(e) => setPromo(e.target.value)}
              onApplyPromo={handleApplyPromo}
              onRemovePromo={handleRemovePromo}
              totalBundles={totalBundles}
              regularPrice={regularPrice}
              bonusPackets={bonusPackets}
              bundleDiscount={bundleDiscount}
              couponDiscount={couponDiscount}
              shipping={shipping}
              total={total}
              onCheckout={handleCheckout}
            />
          </div>

        </div>
      </div>
    </div>
  );
}
