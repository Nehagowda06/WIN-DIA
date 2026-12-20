"use client";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  FiCheckCircle, FiPackage, FiMapPin,
  FiArrowRight, FiShoppingBag, FiTruck
} from "react-icons/fi";
import { useAuth } from "@/src/frontend/hooks/useAuth";
import { getStatusSteps, getStatusLabels } from "@/src/frontend/lib/orderStatusConfig";
import { OrderStatusTracker } from "./OrderStatusTracker";
import { OrderItemsList } from "./OrderItemsList";
import { OrderSummary } from "./OrderSummary";
import styles from "./OrderConfirmationPage.module.css";

export default function OrderConfirmationPage() {
  const searchParams = useSearchParams();
  const orderId = searchParams.get("orderId");
  const { authFetch, user, token, loading: authLoading } = useAuth();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [track, setTrack] = useState(null);

  useEffect(() => {
    // Wait for the session to resolve — authFetch redirects to /login when
    // there is no token yet.
    if (authLoading) return;

    let cancelled = false;
    const finish = (o) => {
      if (cancelled) return;
      setOrder(o);
      setLoading(false);
    };

    // Guests have no session, so they can't call the authenticated order API.
    // Checkout leaves a copy of the order it just placed for them.
    const savedOrder = () => {
      try {
        const o = JSON.parse(sessionStorage.getItem("lastOrder") || "null");
        return o && String(o.id) === String(orderId) ? o : null;
      } catch {
        return null;
      }
    };

    if (!orderId) {
      Promise.resolve().then(() => finish(null));
    } else if (!token) {
      Promise.resolve().then(() => finish(savedOrder()));
    } else {
      authFetch(`/api/orders/${orderId}`)
        .then((r) => r.json())
        .then((d) => finish(d.success ? d.order : savedOrder()))
        .catch(() => finish(savedOrder()));
    }

    return () => { cancelled = true; };
  }, [orderId, authFetch, token, authLoading]);

  // Live courier status. Must stay above the early returns below (hooks rule).
  // If the fetch fails, `track` stays null and the page behaves exactly as before.
  useEffect(() => {
    if (!order?.tracking_token || order.order_status === "cancelled") return;
    let cancelled = false;
    fetch(`/api/track?token=${encodeURIComponent(order.tracking_token)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (!cancelled && d) setTrack(d); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [order?.tracking_token, order?.order_status]);

  if (loading) return (
    <div className={styles.loadWrap}>
      <div className={styles.loadCard}>
        <div className={styles.loadSpinner} />
        <p>Loading your order...</p>
      </div>
    </div>
  );

  if (!order) return (
    <div className={styles.loadWrap}>
      <div className={styles.loadCard}>
        <FiPackage size={48} style={{ color: "var(--coco-faint)" }} />
        <h2>Order not found</h2>
        <Link href="/" className={styles.homeBtn}>Go Home</Link>
      </div>
    </div>
  );

  const isCOD = order.payment_method === 'cod';
  const STATUS_STEPS = getStatusSteps(isCOD);
  const STATUS_LABELS = getStatusLabels(isCOD);

  // Determine current step based on DTDC tracking or order status
  let currentStep = order.order_status;

  // Map DTDC tracking status to our display steps
  if (track?.step) {
    const dtdcStepMapping = {
      'softdata_upload': 'confirmed',  // Show as "Order Confirmed" instead of technical term
      'picked_up': 'shipped',
      'accepted': 'shipped',
      'in_transit': 'shipped',
      'at_destination': 'out_for_delivery',
      'out_for_delivery': 'out_for_delivery',
      'delivered': 'delivered'
    };

    const mappedStep = dtdcStepMapping[track.step] || track.step;

    // Use DTDC status if it's more advanced than database status
    const currentIdx = STATUS_STEPS.indexOf(currentStep);
    const dtdcIdx = STATUS_STEPS.indexOf(mappedStep);
    if (dtdcIdx > currentIdx) {
      currentStep = mappedStep;
    }
  }

  // For online orders that are paid, ensure we're at least at 'confirmed' step
  if (!isCOD && order.payment_status === 'paid' && currentStep === 'placed') {
    currentStep = 'confirmed';
  }

  // For COD orders, check if payment was collected on delivery
  if (isCOD && order.order_status === 'delivered' && order.payment_status === 'cod_collected') {
    currentStep = 'payment_collected';
  }

  const statusIdx = STATUS_STEPS.indexOf(currentStep);
  const addr = order.shipping_address || {};

  return (
    <div className={styles.page}>

      {/* ── Hero ── */}
      <div className={styles.hero}>
        <div className="container">
          <motion.div className={styles.heroInner} initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
            <motion.div className={styles.checkIcon} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 300, delay: 0.2 }}>
              <FiCheckCircle />
            </motion.div>
            <h1>Order <span className="gold-text">Confirmed!</span></h1>
            <p className={styles.heroSub}>Thank you{user?.user_metadata?.name ? `, ${user.user_metadata.name.split(" ")[0]}` : ""}! Your order has been placed successfully.</p>
            <div className={styles.orderBadge}>
              <FiPackage /> Order #{order.order_number}
            </div>
          </motion.div>
        </div>
      </div>

      <div className="container">
        <div className={styles.layout}>

          {/* ── Main ── */}
          <div className={styles.main}>

            {/* Status tracker */}
            <motion.div className={styles.card} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
              <h2><FiTruck style={{ color: "var(--gold)" }} /> Order Status</h2>

              <OrderStatusTracker
                order={order}
                STATUS_STEPS={STATUS_STEPS}
                STATUS_LABELS={STATUS_LABELS}
                statusIdx={statusIdx}
                track={track}
              />
            </motion.div>

            {/* Order items */}
            <motion.div className={styles.card} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
              <h2><FiPackage style={{ color: "var(--gold)" }} /> Items Ordered</h2>
              <OrderItemsList order={order} />
            </motion.div>

            {/* Delivery info */}
            <motion.div className={styles.card} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
              <h2><FiMapPin style={{ color: "var(--gold)" }} /> Delivery Address</h2>
              <div className={styles.addrBlock}>
                <p className={styles.addrName}>{addr.name || addr.full_name}</p>
                <p>{addr.street || addr.address_line1}</p>
                <p>{addr.city}, {addr.state} — {addr.pincode}</p>
                <p>{addr.phone}</p>
              </div>
            </motion.div>

          </div>

          {/* ── Sidebar ── */}
          <div className={styles.sidebar}>
            <motion.div className={styles.summaryCard} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15 }}>
              <h3>Order Summary</h3>
              <div className="gold-divider" style={{ margin: "12px 0 16px" }} />

              <OrderSummary order={order} />
            </motion.div>

            {/* CTA buttons */}
            <motion.div className={styles.ctaCard} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.25 }}>
              {order.order_status === 'cancelled' && (
                <div style={{
                  padding: "12px",
                  marginBottom: "12px",
                  background: "#fef2f2",
                  border: "1px solid #ef4444",
                  borderRadius: "8px",
                  fontSize: "13px",
                  color: "#dc2626",
                  textAlign: "center",
                }}>
                  <strong>Order Cancelled</strong><br />
                  For assistance, please contact customer support.
                </div>
              )}

              <Link href="/profile/orders" className={styles.ordersBtn}>
                View All Orders <FiArrowRight />
              </Link>
              <Link href="/shop" className={styles.ordersBtn}>
                <FiShoppingBag /> Continue Shopping
              </Link>
            </motion.div>
          </div>

        </div>
      </div>
    </div>
  );
}
