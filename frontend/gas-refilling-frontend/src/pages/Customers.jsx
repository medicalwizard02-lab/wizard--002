import React, { useEffect, useMemo, useState } from "react";
import { customerAPI } from "../services/api";
import { Plus, Search, Phone, Mail, MapPin, User, Pencil, Trash2, X } from "lucide-react";

const Customers = () => {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [query, setQuery] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ customer_name: "", phone: "", email: "", address: "" });

  const [showEdit, setShowEdit] = useState(false);
  const [editing, setEditing] = useState(null);
  const [editForm, setEditForm] = useState({ customer_name: "", phone: "", email: "", address: "", total_debt: "0" });
  const [showDelete, setShowDelete] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [deleteWarning, setDeleteWarning] = useState(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await customerAPI.getAll();
      setCustomers(Array.isArray(res.data) ? res.data : []);
    } catch (e) {
      setError(e?.response?.data?.message || e?.message || "Failed to load customers");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter((c) => {
      const name = String(c.customer_name || "").toLowerCase();
      const phone = String(c.phone || "").toLowerCase();
      const email = String(c.email || "").toLowerCase();
      return name.includes(q) || phone.includes(q) || email.includes(q);
    });
  }, [customers, query]);

  const onCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await customerAPI.create(form);
      setShowAdd(false);
      setForm({ customer_name: "", phone: "", email: "", address: "" });
      await load();
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || "Failed to create customer");
    } finally {
      setSaving(false);
    }
  };

  const openEdit = (c) => {
    setEditing(c);
    setEditForm({
      customer_name: c.customer_name || "",
      phone: c.phone || "",
      email: c.email || "",
      address: c.address || "",
      total_debt: String(c.total_debt ?? 0),
    });
    setError(null);
    setShowEdit(true);
  };

  const closeEdit = () => {
    setShowEdit(false);
    setEditing(null);
    setSaving(false);
  };

  const onUpdate = async (e) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    setError(null);
    try {
      await customerAPI.update(editing.customer_id, {
        customer_name: editForm.customer_name,
        phone: editForm.phone,
        email: editForm.email,
        address: editForm.address,
      });

      const debtValue = Number(editForm.total_debt);
      if (Number.isFinite(debtValue) && debtValue >= 0) {
        await customerAPI.updateDebt(editing.customer_id, debtValue);
      }

      closeEdit();
      await load();
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || "Failed to update customer");
    } finally {
      setSaving(false);
    }
  };

  const openDelete = (c) => {
    setDeleting(c);
    setDeleteWarning(null);
    setError(null);
    setShowDelete(true);
  };

  const closeDelete = () => {
    setShowDelete(false);
    setDeleting(null);
    setDeleteWarning(null);
    setSaving(false);
  };

  const doDelete = async (force = false) => {
    if (!deleting) return;
    setSaving(true);
    setError(null);
    try {
      await customerAPI.delete(deleting.customer_id, force);
      closeDelete();
      await load();
    } catch (err) {
      if (err?.response?.status === 423) {
        setDeleteWarning(err.response.data);
      } else {
        setError(err?.response?.data?.message || err?.message || "Failed to delete customer");
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, color: "#0f172a" }}>Customers</h1>
          <p style={{ margin: "6px 0 0", color: "#64748b", fontSize: 14 }}>Manage your customers and their contact details.</p>
        </div>
        <button
          onClick={() => setShowAdd(true)}
          style={{
            background: "#3b82f6",
            color: "white",
            border: "none",
            borderRadius: 10,
            padding: "10px 14px",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: 8,
            fontWeight: 600,
          }}
        >
          <Plus style={{ width: 18, height: 18 }} />
          Add Customer
        </button>
      </div>

      <div style={{
        background: "white",
        border: "1px solid #e2e8f0",
        borderRadius: 12,
        boxShadow: "0 1px 3px rgba(0,0,0,0.06)",
        overflow: "hidden"
      }}>
        <div style={{ padding: 16, borderBottom: "1px solid #e2e8f0", display: "flex", gap: 12, alignItems: "center" }}>
          <div style={{ position: "relative", flex: 1 }}>
            <Search style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", width: 18, height: 18, color: "#64748b" }} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search customers..."
              style={{
                width: "100%",
                padding: "10px 12px 10px 38px",
                borderRadius: 10,
                border: "1px solid #cbd5e1",
                outline: "none",
                fontSize: 14,
              }}
            />
          </div>
          <button
            onClick={load}
            style={{
              background: "#f1f5f9",
              border: "1px solid #e2e8f0",
              borderRadius: 10,
              padding: "10px 12px",
              cursor: "pointer",
              fontWeight: 600,
              color: "#0f172a"
            }}
          >
            Refresh
          </button>
        </div>

        {error && (
          <div style={{ padding: 16, color: "#b91c1c", background: "#fef2f2", borderBottom: "1px solid #fecaca" }}>{error}</div>
        )}

        {loading ? (
          <div style={{ padding: 24, color: "#64748b" }}>Loading customers...</div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead style={{ background: "#f8fafc" }}>
                <tr>
                  <th style={{ textAlign: "left", padding: 12, fontSize: 12, letterSpacing: 0.6, color: "#64748b", borderBottom: "1px solid #e2e8f0" }}>Customer</th>
                  <th style={{ textAlign: "left", padding: 12, fontSize: 12, letterSpacing: 0.6, color: "#64748b", borderBottom: "1px solid #e2e8f0" }}>Phone</th>
                  <th style={{ textAlign: "left", padding: 12, fontSize: 12, letterSpacing: 0.6, color: "#64748b", borderBottom: "1px solid #e2e8f0" }}>Email</th>
                  <th style={{ textAlign: "left", padding: 12, fontSize: 12, letterSpacing: 0.6, color: "#64748b", borderBottom: "1px solid #e2e8f0" }}>Address</th>
                  <th style={{ textAlign: "right", padding: 12, fontSize: 12, letterSpacing: 0.6, color: "#64748b", borderBottom: "1px solid #e2e8f0" }}>Total Debt</th>
                  <th style={{ textAlign: "right", padding: 12, fontSize: 12, letterSpacing: 0.6, color: "#64748b", borderBottom: "1px solid #e2e8f0" }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((c) => (
                  <tr key={c.customer_id}>
                    <td style={{ padding: 12, borderBottom: "1px solid #f1f5f9" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <div style={{ width: 34, height: 34, borderRadius: 10, background: "#e0f2fe", display: "flex", alignItems: "center", justifyContent: "center" }}>
                          <User style={{ width: 18, height: 18, color: "#0284c7" }} />
                        </div>
                        <div>
                          <div style={{ fontWeight: 700, color: "#0f172a" }}>{c.customer_name}</div>
                          <div style={{ fontSize: 12, color: "#64748b" }}>ID: {c.customer_id}</div>
                        </div>
                      </div>
                    </td>
                    <td style={{ padding: 12, borderBottom: "1px solid #f1f5f9", color: "#0f172a" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <Phone style={{ width: 16, height: 16, color: "#64748b" }} />
                        <span>{c.phone || "—"}</span>
                      </div>
                    </td>
                    <td style={{ padding: 12, borderBottom: "1px solid #f1f5f9", color: "#0f172a" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <Mail style={{ width: 16, height: 16, color: "#64748b" }} />
                        <span>{c.email || "—"}</span>
                      </div>
                    </td>
                    <td style={{ padding: 12, borderBottom: "1px solid #f1f5f9", color: "#0f172a" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <MapPin style={{ width: 16, height: 16, color: "#64748b" }} />
                        <span>{c.address || "—"}</span>
                      </div>
                    </td>
                    <td style={{ padding: 12, borderBottom: "1px solid #f1f5f9", textAlign: "right", fontWeight: 700, color: "#0f172a" }}>
                      KES {Number(c.total_debt || 0).toLocaleString()}
                    </td>
                    <td style={{ padding: 12, borderBottom: "1px solid #f1f5f9", textAlign: "right" }}>
                      <div style={{ display: "inline-flex", gap: 8 }}>
                        <button
                          onClick={() => openEdit(c)}
                          style={{
                            border: "1px solid #e2e8f0",
                            background: "#f8fafc",
                            borderRadius: 10,
                            padding: "8px 10px",
                            cursor: "pointer",
                            fontWeight: 800,
                            color: "#0f172a",
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 6,
                            fontSize: 12,
                          }}
                        >
                          <Pencil style={{ width: 16, height: 16 }} />
                          Edit
                        </button>
                        <button
                          onClick={() => openDelete(c)}
                          style={{
                            border: "1px solid #fecaca",
                            background: "#fef2f2",
                            borderRadius: 10,
                            padding: "8px 10px",
                            cursor: "pointer",
                            fontWeight: 900,
                            color: "#b91c1c",
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 6,
                            fontSize: 12,
                          }}
                        >
                          <Trash2 style={{ width: 16, height: 16 }} />
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={6} style={{ padding: 20, color: "#64748b", textAlign: "center" }}>No customers found.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showEdit && (
        <div style={{
          position: "fixed",
          inset: 0,
          background: "rgba(15, 23, 42, 0.55)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: 16,
          zIndex: 110
        }}>
          <div style={{ width: "100%", maxWidth: 600, background: "white", borderRadius: 14, border: "1px solid #e2e8f0", boxShadow: "0 30px 60px rgba(0,0,0,0.25)", overflow: "hidden" }}>
            <div style={{ padding: 16, borderBottom: "1px solid #e2e8f0", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div>
                <div style={{ fontWeight: 900, color: "#0f172a" }}>Edit Customer</div>
                <div style={{ marginTop: 4, fontSize: 12, color: "#64748b", fontWeight: 700 }}>ID: {editing?.customer_id}</div>
              </div>
              <button onClick={closeEdit} style={{ background: "transparent", border: "none", cursor: "pointer", color: "#64748b" }} aria-label="Close">
                <X style={{ width: 20, height: 20 }} />
              </button>
            </div>
            <form onSubmit={onUpdate} style={{ padding: 16 }}>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
                <div style={{ gridColumn: "1 / -1" }}>
                  <label style={{ fontSize: 12, color: "#64748b", fontWeight: 800 }}>Customer Name</label>
                  <input
                    value={editForm.customer_name}
                    onChange={(e) => setEditForm({ ...editForm, customer_name: e.target.value })}
                    required
                    style={{ width: "100%", padding: "10px 12px", border: "1px solid #cbd5e1", borderRadius: 10, outline: "none" }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: 12, color: "#64748b", fontWeight: 800 }}>Phone</label>
                  <input
                    value={editForm.phone}
                    onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                    style={{ width: "100%", padding: "10px 12px", border: "1px solid #cbd5e1", borderRadius: 10, outline: "none" }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: 12, color: "#64748b", fontWeight: 800 }}>Email</label>
                  <input
                    value={editForm.email}
                    onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                    style={{ width: "100%", padding: "10px 12px", border: "1px solid #cbd5e1", borderRadius: 10, outline: "none" }}
                  />
                </div>
                <div style={{ gridColumn: "1 / -1" }}>
                  <label style={{ fontSize: 12, color: "#64748b", fontWeight: 800 }}>Address</label>
                  <input
                    value={editForm.address}
                    onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
                    style={{ width: "100%", padding: "10px 12px", border: "1px solid #cbd5e1", borderRadius: 10, outline: "none" }}
                  />
                </div>
                <div style={{ gridColumn: "1 / -1" }}>
                  <label style={{ fontSize: 12, color: "#64748b", fontWeight: 800 }}>Total Debt (KES)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={editForm.total_debt}
                    onChange={(e) => setEditForm({ ...editForm, total_debt: e.target.value })}
                    style={{ width: "100%", padding: "10px 12px", border: "1px solid #cbd5e1", borderRadius: 10, outline: "none" }}
                  />
                  <div style={{ marginTop: 6, fontSize: 12, color: "#64748b" }}>
                    This sets the customer debt to an exact value in the database.
                  </div>
                </div>
              </div>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 16 }}>
                <button
                  type="button"
                  onClick={closeEdit}
                  style={{ padding: "10px 14px", borderRadius: 10, border: "1px solid #e2e8f0", background: "#f8fafc", cursor: "pointer", fontWeight: 800, color: "#0f172a" }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  style={{ padding: "10px 14px", borderRadius: 10, border: "none", background: saving ? "#94a3b8" : "#3b82f6", cursor: saving ? "not-allowed" : "pointer", fontWeight: 900, color: "white" }}
                >
                  {saving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showDelete && (
        <div style={{
          position: "fixed",
          inset: 0,
          background: "rgba(15, 23, 42, 0.55)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: 16,
          zIndex: 120
        }}>
          <div style={{ width: "100%", maxWidth: 540, background: "white", borderRadius: 14, border: "1px solid #e2e8f0", boxShadow: "0 30px 60px rgba(0,0,0,0.25)", overflow: "hidden" }}>
            <div style={{ padding: 16, borderBottom: "1px solid #e2e8f0", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div style={{ fontWeight: 900, color: "#0f172a" }}>Delete Customer</div>
              <button onClick={closeDelete} style={{ background: "transparent", border: "none", cursor: "pointer", color: "#64748b" }} aria-label="Close">
                <X style={{ width: 20, height: 20 }} />
              </button>
            </div>
            <div style={{ padding: 16 }}>
              <div style={{ color: "#0f172a", fontWeight: 800, marginBottom: 6 }}>{deleting?.customer_name}</div>
              <div style={{ fontSize: 13, color: "#64748b", marginBottom: 12 }}>This will soft-delete the customer (set inactive) in the database.</div>

              {deleteWarning && (
                <div style={{
                  border: "1px solid #fde68a",
                  background: "#fffbeb",
                  color: "#92400e",
                  padding: 12,
                  borderRadius: 12,
                  fontSize: 13,
                  fontWeight: 700,
                  marginBottom: 12
                }}>
                  <div style={{ fontWeight: 900, marginBottom: 6 }}>{deleteWarning.message}</div>
                  <div style={{ fontWeight: 700 }}>
                    Sales: {deleteWarning?.dependencies?.sales ?? 0} • Debts: {deleteWarning?.dependencies?.debts ?? 0}
                  </div>
                  <div style={{ marginTop: 8, fontWeight: 700 }}>
                    You can force delete only if you really want to (not recommended).
                  </div>
                </div>
              )}

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
                <button
                  type="button"
                  onClick={closeDelete}
                  style={{ padding: "10px 14px", borderRadius: 10, border: "1px solid #e2e8f0", background: "#f8fafc", cursor: "pointer", fontWeight: 800, color: "#0f172a" }}
                >
                  Cancel
                </button>
                {!deleteWarning ? (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => doDelete(false)}
                    style={{ padding: "10px 14px", borderRadius: 10, border: "none", background: saving ? "#94a3b8" : "#ef4444", cursor: saving ? "not-allowed" : "pointer", fontWeight: 900, color: "white" }}
                  >
                    {saving ? "Deleting..." : "Delete"}
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => doDelete(true)}
                    style={{ padding: "10px 14px", borderRadius: 10, border: "none", background: saving ? "#94a3b8" : "#b91c1c", cursor: saving ? "not-allowed" : "pointer", fontWeight: 900, color: "white" }}
                  >
                    {saving ? "Deleting..." : "Force Delete"}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {showAdd && (
        <div style={{
          position: "fixed",
          inset: 0,
          background: "rgba(15, 23, 42, 0.55)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: 16,
          zIndex: 100
        }}>
          <div style={{ width: "100%", maxWidth: 520, background: "white", borderRadius: 14, border: "1px solid #e2e8f0", boxShadow: "0 30px 60px rgba(0,0,0,0.25)" }}>
            <div style={{ padding: 16, borderBottom: "1px solid #e2e8f0", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div style={{ fontWeight: 800, color: "#0f172a" }}>Add Customer</div>
              <button
                onClick={() => setShowAdd(false)}
                style={{ background: "transparent", border: "none", cursor: "pointer", color: "#64748b", fontWeight: 800 }}
              >
                Close
              </button>
            </div>
            <form onSubmit={onCreate} style={{ padding: 16 }}>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
                <div style={{ gridColumn: "1 / -1" }}>
                  <label style={{ fontSize: 12, color: "#64748b", fontWeight: 700 }}>Customer Name</label>
                  <input
                    value={form.customer_name}
                    onChange={(e) => setForm({ ...form, customer_name: e.target.value })}
                    required
                    style={{ width: "100%", padding: "10px 12px", border: "1px solid #cbd5e1", borderRadius: 10, outline: "none" }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: 12, color: "#64748b", fontWeight: 700 }}>Phone</label>
                  <input
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    style={{ width: "100%", padding: "10px 12px", border: "1px solid #cbd5e1", borderRadius: 10, outline: "none" }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: 12, color: "#64748b", fontWeight: 700 }}>Email</label>
                  <input
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    style={{ width: "100%", padding: "10px 12px", border: "1px solid #cbd5e1", borderRadius: 10, outline: "none" }}
                  />
                </div>
                <div style={{ gridColumn: "1 / -1" }}>
                  <label style={{ fontSize: 12, color: "#64748b", fontWeight: 700 }}>Address</label>
                  <input
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    style={{ width: "100%", padding: "10px 12px", border: "1px solid #cbd5e1", borderRadius: 10, outline: "none" }}
                  />
                </div>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 16 }}>
                <button
                  type="button"
                  onClick={() => setShowAdd(false)}
                  style={{ padding: "10px 14px", borderRadius: 10, border: "1px solid #e2e8f0", background: "#f8fafc", cursor: "pointer", fontWeight: 700, color: "#0f172a" }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  style={{ padding: "10px 14px", borderRadius: 10, border: "none", background: saving ? "#94a3b8" : "#3b82f6", cursor: saving ? "not-allowed" : "pointer", fontWeight: 800, color: "white" }}
                >
                  {saving ? "Saving..." : "Save Customer"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Customers;
