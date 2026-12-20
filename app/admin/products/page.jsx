"use client";

import { useState } from "react";
import toast from "react-hot-toast";
import styles from "../admin.module.css";
import Pagination from "../Pagination";
import { EMPTY_PRODUCT, PRODUCTS_PAGE_SIZE } from "../_lib/productConstants";
import { buildProductPayload, productToForm } from "../_lib/productUtils";
import { useAdminProducts } from "../_lib/useAdminProducts";
import { ProductForm } from "../_components/ProductForm";
import { ProductsTable } from "../_components/ProductsTable";

// ---- Page ----
export default function AdminProductsPage() {
  const { products, loading, page, total, totalPages, setPage, createProduct, updateProduct, deleteProduct } = useAdminProducts();
  const [form, setForm] = useState(EMPTY_PRODUCT);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null); // product open in the Edit modal
  const [editForm, setEditForm] = useState(EMPTY_PRODUCT);

  const handleSubmit = async (e) => {
    e.preventDefault();

    const { error, payload } = buildProductPayload(form);
    if (error) return toast.error(error);

    const ok = await createProduct(payload);
    if (ok) {
      setForm(EMPTY_PRODUCT);
      setShowForm(false);
    }
  };

  const openEdit = (product) => {
    setEditing(product);
    setEditForm(productToForm(product));
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();

    const { error, payload } = buildProductPayload(editForm);
    if (error) return toast.error(error);

    const ok = await updateProduct(editing, payload);
    if (ok) {
      toast.success("Product updated");
      setEditing(null);
    }
  };

  const handleDelete = async (product) => {
    if (!window.confirm(`Delete "${product.name}"? This cannot be undone.`)) return;
    await deleteProduct(product);
  };

  return (
    <>
      <div className={styles.toolbar}>
        <div>
          <h1 className={styles.topTitle}>Products</h1>
          <p className={styles.muted}>Add products, update stock, and hide/show products.</p>
        </div>
        <button className={styles.button} onClick={() => setShowForm((value) => !value)}>
          {showForm ? "Close" : "+ Add Product"}
        </button>
      </div>

      {showForm && <ProductForm form={form} onChange={setForm} onSubmit={handleSubmit} />}

      <section className={styles.panel}>
        <ProductsTable
          products={products}
          loading={loading}
          onUpdate={updateProduct}
          onEdit={openEdit}
          onDelete={handleDelete}
        />
        <Pagination
          page={page}
          totalPages={totalPages}
          total={total}
          pageSize={PRODUCTS_PAGE_SIZE}
          itemCount={products.length}
          onPageChange={setPage}
        />
      </section>

      {/* Edit modal — reuses the validated Add Product form fields */}
      {editing && (
        <div className={styles.modal} onClick={() => setEditing(null)}>
          <div
            className={styles.modalContent}
            style={{ maxWidth: 760 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className={styles.modalHeader}>
              <h2>Edit Product</h2>
              <button className={styles.closeBtn} onClick={() => setEditing(null)}>
                ✕
              </button>
            </div>
            <div style={{ padding: 20, overflowY: "auto" }}>
              <ProductForm
                form={editForm}
                onChange={setEditForm}
                onSubmit={handleEditSubmit}
                submitLabel="Save Changes"
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
