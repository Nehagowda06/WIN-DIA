"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { useAuth } from "@/src/frontend/hooks/useAuth";
import styles from "../admin.module.css";
import Pagination from "../Pagination";

const PAGE_SIZE = 50;

// ---- Data hook: encapsulates all user API calls (list) ----
function useAdminUsers() {
  const { authFetch } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState({ total: 0, totalPages: 1 });
  const requestSeq = useRef(0);

  const loadUsers = useCallback(() => {
    const reqId = ++requestSeq.current;
    setLoading(true);
    authFetch(`/api/admin/users?page=${page}&limit=${PAGE_SIZE}`)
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

function formatJoinedDate(createdAt) {
  return createdAt ? new Date(createdAt).toLocaleDateString("en-IN") : "-";
}

// ---- Users table row ----
function UserRow({ user }) {
  const isAdminRole = user.role === "admin";
  return (
    <tr>
      <td>{user.full_name || user.name || "-"}</td>
      <td>{user.email}</td>
      <td>{user.phone || "-"}</td>
      <td>
        <span
          style={{
            display: "inline-block",
            padding: "4px 12px",
            borderRadius: "12px",
            fontSize: "12px",
            fontWeight: 600,
            textTransform: "capitalize",
            backgroundColor: isAdminRole ? "#8b5cf618" : "#10b98118",
            color: isAdminRole ? "#8b5cf6" : "#10b981",
            border: `1px solid ${isAdminRole ? "#8b5cf640" : "#10b98140"}`,
          }}
        >
          {user.role || "customer"}
        </span>
      </td>
      <td>{formatJoinedDate(user.created_at)}</td>
    </tr>
  );
}

// ---- Users table ----
function UsersTable({ users, loading }) {
  if (loading) return <div className={styles.empty}>Loading users...</div>;

  return (
    <div className={styles.tableWrap}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th>Name</th>
            <th>Email</th>
            <th>Phone</th>
            <th>Role</th>
            <th>Joined</th>
          </tr>
        </thead>
        <tbody>
          {users.map((user) => (
            <UserRow key={user.id} user={user} />
          ))}
          {!users.length && (
            <tr>
              <td colSpan="5">No users found.</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

// ---- Page ----
export default function AdminUsersPage() {
  const { users, loading, page, total, totalPages, setPage } = useAdminUsers();

  return (
    <>
      <div className={styles.toolbar}>
        <div>
          <h1 className={styles.topTitle}>Users</h1>
          <p className={styles.muted}>View registered customers and their roles.</p>
        </div>
      </div>
      <section className={styles.panel}>
        <UsersTable users={users} loading={loading} />
        <Pagination
          page={page}
          totalPages={totalPages}
          total={total}
          pageSize={PAGE_SIZE}
          itemCount={users.length}
          onPageChange={setPage}
        />
      </section>
    </>
  );
}