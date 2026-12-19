"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { useAuth } from "@/src/frontend/hooks/useAuth";
import { PRODUCTS_PAGE_SIZE } from "./productConstants";

// ---- Data hook: encapsulates all product API calls (list / create / update / delete) ----
export function useAdminProducts() {
  const { authFetch } = useAuth();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState({ total: 0, totalPages: 1 });
  const requestSeq = useRef(0);

  const loadProducts = useCallback(() => {
    const reqId = ++requestSeq.current;
    setLoading(true);
    authFetch(`/api/admin/products?page=${page}&limit=${PRODUCTS_PAGE_SIZE}`)
      .then((res) => res.json())
      .then((data) => {
        if (reqId !== requestSeq.current) return; // stale response — ignore
        if (data.success) {
          const items = data.data?.items || data.products || data.data || [];
          setProducts(Array.isArray(items) ? items : []);
          setMeta({
            total: data.data?.total ?? (Array.isArray(items) ? items.length : 0),
            totalPages: data.data?.totalPages ?? 1,
          });
        } else {
          toast.error(data.error || "Could not load products");
        }
      })
      .finally(() => {
        if (reqId === requestSeq.current) setLoading(false);
      });
  }, [authFetch, page]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const createProduct = useCallback(
    async (form) => {
      const res = await authFetch("/api/admin/products", {
        method: "POST",
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!data.success) {
        toast.error(data.error || "Could not save product");
        return false;
      }
      toast.success("Product added");
      loadProducts();
      return true;
    },
    [authFetch, loadProducts]
  );

  const updateProduct = useCallback(
    async (product, patch) => {
      // Optimistic update: apply immediately, keep the pre-request (server) state
      // as the rollback target in case the save fails.
      setProducts((prev) =>
        prev.map((p) => (p.id === product.id ? { ...p, ...patch } : p))
      );
      try {
        const res = await authFetch(`/api/admin/products/${product.id}`, {
          method: "PATCH",
          body: JSON.stringify(patch),
        });
        const data = await res.json().catch(() => null);
        if (!res.ok || !data?.success) {
          // Roll back to the previous server values on a failed save
          setProducts((prev) => prev.map((p) => (p.id === product.id ? product : p)));
          toast.error(data?.error || "Could not update product");
          return false;
        }
        loadProducts();
        return true;
      } catch {
        // Network failure — roll back and tell the user
        setProducts((prev) => prev.map((p) => (p.id === product.id ? product : p)));
        toast.error("Could not update product — check your connection");
        return false;
      }
    },
    [authFetch, loadProducts]
  );

  const deleteProduct = useCallback(
    async (product) => {
      try {
        const res = await authFetch(`/api/admin/products/${product.id}`, {
          method: "DELETE",
        });
        const data = await res.json().catch(() => null);
        if (!res.ok || !data?.success) {
          toast.error(data?.error || "Could not delete product");
          return false;
        }
        toast.success("Product deleted");
        loadProducts();
        return true;
      } catch {
        toast.error("Could not delete product — check your connection");
        return false;
      }
    },
    [authFetch, loadProducts]
  );

  return { products, loading, page, total: meta.total, totalPages: meta.totalPages, setPage, createProduct, updateProduct, deleteProduct };
}
