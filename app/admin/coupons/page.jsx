"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { useAuth } from "@/src/frontend/hooks/useAuth";
import styles from "../admin.module.css";
import Pagination from "../Pagination";

const EMPTY = { 
  code: "", 
  description: "",
  discount_type: "percentage", 
  discount_value: "", 
  min_order_amount: "",
  max_discount_amount: "",
  usage_limit: "", 
  starts_at: "",
  expires_at: "" 
};

// datetime-local inputs hold a naive LOCAL string ("2026-12-15T23:59").
// Convert to a proper UTC ISO string for the API/DB (IST 23:59 → 18:29Z).
const toUtcIso = (localValue) =>
  localValue ? new Date(localValue).toISOString() : null;

// DB timestamptz (UTC) → local "YYYY-MM-DDTHH:mm" for datetime-local inputs.
const toLocalInput = (isoValue) => {
  if (!isoValue) return "";
  const date = new Date(isoValue);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
    `T${pad(date.getHours())}:${pad(date.getMinutes())}`
  );
};

function formatMinOrder(value) {
  return value ? `₹${value}` : "-";
}

function formatUsage(timesUsed, usageLimit) {
  return `${timesUsed || 0}${usageLimit ? ` / ${usageLimit}` : ""}`;
}

// Shows the expiry in the admin's LOCAL time (e.g. "15 Dec 2026, 23:59"),
// so a 23:59 IST expiry displays as 23:59 — not 18:29.
function formatExpiry(expiresAt) {
  if (!expiresAt) return "-";
  const date = new Date(expiresAt);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

// Shared payload builder for Create and Edit — includes the timezone conversion.
function buildPayload(form) {
  return {
    code: form.code.trim().toUpperCase(),
    description: form.description.trim() || null,
    discount_type: form.discount_type,
    discount_value: form.discount_value === "" ? null : parseFloat(form.discount_value),
    min_order_amount: form.min_order_amount ? parseFloat(form.min_order_amount) : null,
    max_discount_amount: form.max_discount_amount ? parseFloat(form.max_discount_amount) : null,
    usage_limit: form.usage_limit ? parseInt(form.usage_limit, 10) : null,
    starts_at: toUtcIso(form.starts_at),
    expires_at: toUtcIso(form.expires_at),
  };
}

// Converts a coupon from the API into the string-based shape CouponForm expects,
// turning UTC timestamps back into local datetime-local strings.
function couponToForm(coupon) {
  const toInput = (value) =>
    value === null || value === undefined ? "" : String(value);
  return {
    code: coupon.code || "",
    description: coupon.description || "",
    discount_type: coupon.discount_type || "percentage",
    discount_value: toInput(coupon.discount_value),
    min_order_amount: toInput(coupon.min_order_amount),
    max_discount_amount: toInput(coupon.max_discount_amount),
    usage_limit: toInput(coupon.usage_limit),
    starts_at: toLocalInput(coupon.starts_at),
    expires_at: toLocalInput(coupon.expires_at),
  };
}

function CouponForm({ form, setForm, onSave, submitLabel = "Create Coupon" }) {
  return (
    <form className={`${styles.panel} ${styles.form}`} onSubmit={onSave}>
      <div className={styles.formGrid}>
        <label className={styles.field}>
          Code
          <input
            type="text"
            className={styles.input}
            value={form.code || ""}
            onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
            placeholder="WINDIA10"
            required
          />
        </label>
        
        <label className={styles.field}>
          Discount Type
          <select
            className={styles.select}
            value={form.discount_type || "percentage"}
            onChange={(e) => setForm({ ...form, discount_type: e.target.value })}
            required
          >
            <option value="percentage">Percentage (%)</option>
            <option value="fixed">Fixed Amount (₹)</option>
          </select>
        </label>
        
        <label className={styles.field}>
          {form.discount_type === "percentage" ? "Discount %" : "Discount Amount ₹"}
          <input
            type="number"
            className={styles.input}
            min="1"
            max={form.discount_type === "percentage" ? "100" : undefined}
            step={form.discount_type === "percentage" ? "1" : "0.01"}
            value={form.discount_value || ""}
            onChange={(e) => setForm({ ...form, discount_value: e.target.value })}
            placeholder={form.discount_type === "percentage" ? "10" : "50"}
            required
          />
        </label>
        
        <label className={styles.field}>
          Min Order Amount ₹
          <input
            type="number"
            className={styles.input}
            value={form.min_order_amount || ""}
            onChange={(e) => setForm({ ...form, min_order_amount: e.target.value })}
            placeholder="Optional"
          />
        </label>
        
        <label className={styles.field}>
          Max Discount ₹
          <input
            type="number"
            className={styles.input}
            value={form.max_discount_amount || ""}
            onChange={(e) => setForm({ ...form, max_discount_amount: e.target.value })}
            placeholder="Optional"
          />
        </label>
        
        <label className={styles.field}>
          Usage Limit
          <input
            type="number"
            className={styles.input}
            value={form.usage_limit || ""}
            onChange={(e) => setForm({ ...form, usage_limit: e.target.value })}
            placeholder="Optional"
          />
        </label>
        
        <label className={styles.field}>
          Starts At
          <input
            type="datetime-local"
            className={styles.input}
            value={form.starts_at || ""}
            onChange={(e) => setForm({ ...form, starts_at: e.target.value })}
          />
        </label>
        
        <label className={styles.field}>
          Expires At
          <input
            type="datetime-local"
            className={styles.input}
            value={form.expires_at || ""}
            onChange={(e) => setForm({ ...form, expires_at: e.target.value })}
          />
        </label>
        
        <label className={styles.field} style={{ gridColumn: "1 / -1" }}>
          Description
          <input
            type="text"
            className={styles.input}
            value={form.description || ""}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Optional description"
          />
        </label>
      </div>
      <button className={styles.button} style={{ marginTop: 14 }} type="submit">
        {submitLabel}
      </button>
    </form>
  );
}

function CouponRow({ coupon, onToggle, onEdit, onDelete }) {
  const discountDisplay = coupon.discount_type === 'percentage' 
    ? `${coupon.discount_value}%` 
    : `₹${coupon.discount_value}`;
    
  return (
    <tr>
      <td>
        <strong>{coupon.code}</strong>
        {coupon.description && <div style={{ fontSize: "12px", color: "var(--coco-light)", marginTop: "2px" }}>{coupon.description}</div>}
      </td>
      <td>{discountDisplay}</td>
      <td>{formatMinOrder(coupon.min_order_amount)}</td>
      <td>{formatUsage(coupon.used_count, coupon.usage_limit)}</td>
      <td>{formatExpiry(coupon.expires_at)}</td>
      <td>
        <button className={`${styles.button} ${styles.buttonSecondary}`} onClick={() => onToggle(coupon)}>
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

function CouponsTable({ coupons, loading, onToggle, onEdit, onDelete }) {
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
            <CouponRow key={coupon.id} coupon={coupon} onToggle={onToggle} onEdit={onEdit} onDelete={onDelete} />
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

const PAGE_SIZE = 50;

export default function AdminCouponsPage() {
  const { authFetch } = useAuth();
  const [coupons, setCoupons] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null); // coupon open in the Edit modal
  const [editForm, setEditForm] = useState(EMPTY);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState({ total: 0, totalPages: 1 });
  const requestSeq = useRef(0);

  const load = useCallback(() => {
    const reqId = ++requestSeq.current;
    setLoading(true);
    authFetch(`/api/admin/coupons?page=${page}&limit=${PAGE_SIZE}`)
      .then((res) => res.json())
      .then((data) => {
        if (reqId !== requestSeq.current) return; // stale response — ignore
        if (data.success) {
          const items = data.data?.items || data.coupons || [];
          setCoupons(Array.isArray(items) ? items : []);
          setMeta({
            total: data.data?.total ?? (Array.isArray(items) ? items.length : 0),
            totalPages: data.data?.totalPages ?? 1,
          });
        } else {
          toast.error(data.error || "Could not load coupons");
        }
      })
      .catch((err) => {
        if (reqId !== requestSeq.current) return;
        console.error('[ERROR] Loading coupons failed:', err);
        toast.error("Failed to load coupons");
      })
      .finally(() => {
        if (reqId === requestSeq.current) setLoading(false);
      });
  }, [authFetch, page]);

  useEffect(() => {
    load();
  }, [load]);

  const save = async (e) => {
    e.preventDefault();

    // Shared builder: coerces numbers and converts local datetime → UTC ISO
    const payload = buildPayload(form);

    try {
      const res = await authFetch("/api/admin/coupons", { 
        method: "POST", 
        body: JSON.stringify(payload) 
      });
      const data = await res.json();

      if (!data.success) {
        console.error('[ERROR] Create coupon failed:', data);
        toast.error(data.error || "Could not create coupon");
        return;
      }
      
      toast.success("Coupon created");
      setForm(EMPTY);
      setShowForm(false);
      load();
    } catch (err) {
      console.error('[ERROR] Create coupon exception:', err);
      toast.error("Failed to create coupon");
    }
  };

  const toggle = async (coupon) => {
    const res = await authFetch("/api/admin/coupons", {
      method: "PATCH",
      body: JSON.stringify({ id: coupon.id, is_active: !coupon.is_active }),
    });
    const data = await res.json();
    if (!data.success) toast.error(data.error || "Could not update coupon");
    else load();
  };

  const openEdit = (coupon) => {
    setEditing(coupon);
    setEditForm(couponToForm(coupon));
  };

  const saveEdit = async (e) => {
    e.preventDefault();

    const payload = buildPayload(editForm);
    try {
      const res = await authFetch("/api/admin/coupons", {
        method: "PUT",
        body: JSON.stringify({ id: editing.id, ...payload }),
      });
      const data = await res.json();
      if (!data.success) {
        toast.error(data.error || "Could not update coupon");
        return;
      }
      toast.success("Coupon updated");
      setEditing(null);
      load();
    } catch (err) {
      console.error('[ERROR] Update coupon exception:', err);
      toast.error("Failed to update coupon");
    }
  };

  const remove = async (coupon) => {
    if (!window.confirm(`Delete coupon "${coupon.code}"? This cannot be undone.`)) return;
    try {
      const res = await authFetch(`/api/admin/coupons?id=${coupon.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!data.success) {
        toast.error(data.error || "Could not delete coupon");
        return;
      }
      toast.success("Coupon deleted");
      load();
    } catch (err) {
      console.error('[ERROR] Delete coupon exception:', err);
      toast.error("Failed to delete coupon");
    }
  };

  return (
    <>
      <div className={styles.toolbar}>
        <div>
          <h1 className={styles.topTitle}>Coupons</h1>
          <p className={styles.muted}>Create and disable discount codes.</p>
        </div>
        <button className={styles.button} onClick={() => setShowForm((value) => !value)}>
          {showForm ? "Close" : "+ New Coupon"}
        </button>
      </div>

      {showForm && <CouponForm form={form} setForm={setForm} onSave={save} />}

      <section className={styles.panel}>
        <CouponsTable
          coupons={coupons}
          loading={loading}
          onToggle={toggle}
          onEdit={openEdit}
          onDelete={remove}
        />
        <Pagination
          page={page}
          totalPages={meta.totalPages}
          total={meta.total}
          pageSize={PAGE_SIZE}
          itemCount={coupons.length}
          onPageChange={setPage}
        />
      </section>

      {/* Edit modal — reuses the validated Coupon form fields */}
      {editing && (
        <div className={styles.modal} onClick={() => setEditing(null)}>
          <div
            className={styles.modalContent}
            style={{ maxWidth: 760 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className={styles.modalHeader}>
              <h2>Edit Coupon</h2>
              <button className={styles.closeBtn} onClick={() => setEditing(null)}>
                ✕
              </button>
            </div>
            <div style={{ padding: 20, overflowY: "auto" }}>
              <CouponForm
                form={editForm}
                setForm={setEditForm}
                onSave={saveEdit}
                submitLabel="Save Changes"
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}