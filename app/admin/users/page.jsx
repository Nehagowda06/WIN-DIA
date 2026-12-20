"use client";

import styles from "../admin.module.css";
import Pagination from "../Pagination";
import { useAdminUsers, USERS_PAGE_SIZE } from "../_lib/useAdminUsers";
import { UsersTable } from "../_components/UsersTable";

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
          pageSize={USERS_PAGE_SIZE}
          itemCount={users.length}
          onPageChange={setPage}
        />
      </section>
    </>
  );
}
