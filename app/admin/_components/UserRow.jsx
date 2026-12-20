import { formatJoinedDate } from "../_lib/useAdminUsers";

// ---- Users table row ----
export function UserRow({ user }) {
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
