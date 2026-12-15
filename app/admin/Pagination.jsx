"use client";

import styles from "./admin.module.css";

// Shared pagination footer for admin lists:
// "Showing X–Y of Z" + Previous / Next controls.
// Z (total) is the exact database count returned by the API, so it stays
// correct even when the current page only holds a slice of the rows.
export default function Pagination({ page, totalPages, total, pageSize, itemCount, onPageChange }) {
  if (!total) return null;

  const from = (page - 1) * pageSize + 1;
  const to = from + Math.max(0, itemCount - 1);
  const atStart = page <= 1;
  const atEnd = page >= totalPages;

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: "12px",
        padding: "12px 16px",
        borderTop: "1px solid rgba(0, 0, 0, 0.08)",
        fontSize: "14px",
        color: "#6b7280",
        flexWrap: "wrap",
      }}
    >
      <span>
        Showing {from}–{to} of {total}
      </span>
      <span style={{ display: "flex", gap: "8px" }}>
        <button
          type="button"
          className={`${styles.button} ${styles.buttonSecondary}`}
          onClick={() => onPageChange(page - 1)}
          disabled={atStart}
          style={atStart ? { opacity: 0.5, cursor: "not-allowed" } : undefined}
        >
          ← Previous
        </button>
        <button
          type="button"
          className={`${styles.button} ${styles.buttonSecondary}`}
          onClick={() => onPageChange(page + 1)}
          disabled={atEnd}
          style={atEnd ? { opacity: 0.5, cursor: "not-allowed" } : undefined}
        >
          Next →
        </button>
      </span>
    </div>
  );
}
