import { FiCheckCircle, FiXCircle, FiClock } from "react-icons/fi";
import styles from "./OrderConfirmationPage.module.css";

export function OrderStatusTracker({ order, STATUS_STEPS, STATUS_LABELS, statusIdx, track }) {
  const lastUpdated = track?.events?.[0]?.time;

  return (
    <>
      {order.order_status === "cancelled" ? (
        <div style={{
          padding: "20px",
          background: "#fef2f2",
          border: "2px solid #ef4444",
          borderRadius: "12px",
          textAlign: "center",
        }}>
          <FiXCircle size={48} style={{ color: "#ef4444", marginBottom: "12px" }} />
          <h3 style={{ color: "#dc2626", marginBottom: "8px" }}>Order Cancelled</h3>
          <p style={{ fontSize: "14px", color: "#991b1b" }}>
            This order has been cancelled.
            {order.payment_status === "refunded" && <><br />Your payment has been refunded.</>}
            {order.payment_status === "paid" && <><br />Refund is being processed.</>}
          </p>
        </div>
      ) : (
        <div className={styles.tracker}>
          {STATUS_STEPS.map((s, i) => (
            <div key={s} className={styles.trackerStep}>
              <div className={`${styles.trackerDot} ${i <= statusIdx ? styles.trackerDotDone : ""} ${i === statusIdx ? styles.trackerDotActive : ""}`}>
                {i < statusIdx ? <FiCheckCircle /> : i + 1}
              </div>
              <p className={`${styles.trackerLabel} ${i <= statusIdx ? styles.trackerLabelDone : ""}`}>{STATUS_LABELS[s]}</p>
              {i < STATUS_STEPS.length - 1 && <div className={`${styles.trackerLine} ${i < statusIdx ? styles.trackerLineDone : ""}`} />}
            </div>
          ))}
        </div>
      )}

      {/* Live courier status */}
      {track && order.order_status !== "cancelled" && (
        <div style={{ marginTop: 20, paddingTop: 16, borderTop: "1px solid rgba(201,168,76,0.25)" }}>
          <p style={{ fontWeight: 700, color: "#3B1F0F", marginBottom: 4 }}>
            Tracking Status: {track.label}
          </p>
          {lastUpdated && (
            <p style={{ color: "#6B5948", fontSize: 13, margin: "4px 0" }}>
              <FiClock style={{ display: "inline", marginRight: 4 }} />
              Last updated: {lastUpdated}
            </p>
          )}
          {track.expectedDelivery && (
            <p style={{ color: "#059669", fontSize: 13, margin: "4px 0" }}>
              Expected delivery: {track.expectedDelivery}
            </p>
          )}
          {track.issue && (
            <div style={{
              marginTop: 12,
              padding: "10px 12px",
              background: "#fef3c7",
              border: "1px solid #f59e0b",
              borderRadius: "8px",
            }}>
              <p style={{ color: "#b45309", fontSize: 13, margin: 0, fontWeight: 600 }}>
                ⚠️ Delivery Issue Detected
              </p>
              <p style={{ color: "#92400e", fontSize: 12, margin: "4px 0 0 0" }}>
                Please contact customer support for assistance.
              </p>
            </div>
          )}

          {/* Tracking Events */}
          {track.events && track.events.length > 0 && (
            <details style={{ marginTop: 12 }}>
              <summary style={{
                cursor: "pointer",
                color: "#C9A84C",
                fontSize: 13,
                fontWeight: 600,
                userSelect: "none",
              }}>
                View tracking history ({track.events.length} updates)
              </summary>
              <div style={{
                marginTop: 8,
                paddingLeft: 12,
                borderLeft: "2px solid rgba(201,168,76,0.3)",
              }}>
                {track.events.map((event, idx) => (
                  <div key={idx} style={{
                    marginBottom: 12,
                    paddingBottom: 12,
                    borderBottom: idx < track.events.length - 1 ? "1px solid rgba(201,168,76,0.15)" : "none",
                  }}>
                    <p style={{ fontSize: 12, color: "#3B1F0F", margin: "0 0 2px 0", fontWeight: 600 }}>
                      {event.status}
                    </p>
                    {event.location && (
                      <p style={{ fontSize: 11, color: "#6B5948", margin: "0 0 2px 0" }}>
                        📍 {event.location}
                      </p>
                    )}
                    <p style={{ fontSize: 11, color: "#9CA3AF", margin: 0 }}>
                      {event.time}
                    </p>
                  </div>
                ))}
              </div>
            </details>
          )}
        </div>
      )}

      {!track && order.tracking_token && order.order_status !== "cancelled" && (
        <div style={{
          marginTop: 16,
          padding: "12px",
          background: "#f3f4f6",
          borderRadius: "8px",
          textAlign: "center",
        }}>
          <p style={{ fontSize: 13, color: "#6b7280", margin: 0 }}>
            Tracking information will be available once the shipment is processed by our courier partner.
          </p>
        </div>
      )}
    </>
  );
}
