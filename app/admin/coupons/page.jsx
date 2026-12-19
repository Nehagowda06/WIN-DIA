"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { useAuth } from "@/src/frontend/hooks/useAuth";
import styles from "../admin.module.css";
import Pagination from "../Pagination";
import { EMPTY_COUPON, COUPONS_PAGE_SIZE } from "../_lib/couponConstants";
import { buildCouponPayload, couponToForm } from "../_lib/couponUtils";
import { CouponForm } from "../_components/CouponForm";
import { CouponsTable } from "../_components/CouponsTable";

export default function AdminCouponsPage() {
  const { authFetch } = useAuth();
  const [coupons, setCoupons] = useState([]);
  const [form, setForm] = useState(EMPTY_COUPON);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null); // coupon open in the Edit modal
  const [editForm, setEditForm] = useState(EMPTY_COUPON);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState({ total: 0, totalPages: 1 });
  const requestSeq = useRef(0);

  const load = useCallback(() => {
    const reqId = ++requestSeq.current;
    setLoading(true);
    authFetch(`/api/admin/coupons?page=${page}&limit=${COUPONS_PAGE_SIZE}`)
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
    const payload = buildCouponPayload(form);

    try {
      const res = await authFetch("/api/admin/coupons", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!data.success) {
        console.error('[ERROR] Create coupon failed:', data);
        toast.error(data.error || "Could not create coupon");
        return;
      }

      toast.success("Coupon created");
      setForm(EMPTY_COUPON);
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

    const payload = buildCouponPayload(editForm);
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
          pageSize={COUPONS_PAGE_SIZE}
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
