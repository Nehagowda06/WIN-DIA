"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { useAuth } from "@/src/frontend/hooks/useAuth";

export const USERS_PAGE_SIZE = 50;

// ---- Data hook: encapsulates all user API calls (list) ----
export function useAdminUsers() {
  const { authFetch } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState({ total: 0, totalPages: 1 });
  const requestSeq = useRef(0);

  const loadUsers = useCallback(() => {
    const reqId = ++requestSeq.current;
    setLoading(true);
    authFetch(`/api/admin/users?page=${page}&limit=${USERS_PAGE_SIZE}`)
      .then((res) => res.json())
      .then((data) => {
        if (reqId !== requestSeq.current) return; // stale response — ignore
        if (data.success) {
          const items = data.data?.items || data.users || (Array.isArray(data.data) ? data.data : data.data ? [data.data] : []);
          setUsers(Array.isArray(items) ? items : []);
          setMeta({
            total: data.data?.total ?? (Array.isArray(items) ? items.length : 0),
            totalPages: data.data?.totalPages ?? 1,
          });
        } else {
          toast.error(data.error || "Could not load users");
        }
      })
      .finally(() => {
        if (reqId === requestSeq.current) setLoading(false);
      });
  }, [authFetch, page]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  return { users, loading, page, total: meta.total, totalPages: meta.totalPages, setPage };
}

export function formatJoinedDate(createdAt) {
  return createdAt ? new Date(createdAt).toLocaleDateString("en-IN") : "-";
}
