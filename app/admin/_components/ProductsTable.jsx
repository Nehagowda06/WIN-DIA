import styles from "../admin.module.css";
import { ProductRow } from "./ProductRow";

// ---- Products table ----
export function ProductsTable({ products, loading, onUpdate, onEdit, onDelete }) {
  if (loading) return <div className={styles.empty}>Loading products...</div>;

  return (
    <div className={styles.tableWrap}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th>Name</th>
            <th>Flavor</th>
            <th>SKU</th>
            <th>Price</th>
            <th>Stock</th>
            <th>Featured</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {products.map((product) => (
            <ProductRow
              key={product.id}
              product={product}
              onUpdate={onUpdate}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          ))}
          {!products.length && (
            <tr>
              <td colSpan="8">No products found.</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
