import React, { useEffect, useMemo, useState } from "react";
import { expenseAPI } from "../services/api";
import { Plus, Search, DollarSign } from "lucide-react";

const Expenses = () => {
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [query, setQuery] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    expense_date: new Date().toISOString().slice(0, 10),
    category: "",
    description: "",
    amount: "",
    payment_method: "cash",
  });

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await expenseAPI.getAll();
      setExpenses(Array.isArray(res.data) ? res.data : []);
    } catch (e) {
      setError(e?.response?.data?.message || e?.message || "Failed to load expenses");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return expenses;
    return expenses.filter((x) => {
      const cat = String(x.category || "").toLowerCase();
      const desc = String(x.description || "").toLowerCase();
      const method = String(x.payment_method || "").toLowerCase();
      return cat.includes(q) || desc.includes(q) || method.includes(q);
    });
  }, [expenses, query]);

  const total = useMemo(() => {
    return filtered.reduce((sum, e) => sum + Number(e.amount || 0), 0);
  }, [filtered]);

  const onCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await expenseAPI.create({
        ...form,
        amount: Number(form.amount),
      });
      setShowAdd(false);
      setForm({
        expense_date: new Date().toISOString().slice(0, 10),
        category: "",
        description: "",
        amount: "",
        payment_method: "cash",
      });
      await load();
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || "Failed to create expense");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800, color: "#0f172a" }}>Expenses</h1>
          <p style={{ margin: "6px 0 0", color: "#64748b", fontSize: 14 }}>Track business expenses and payments.</p>
        </div>
        <button
          onClick={() => setShowAdd(true)}
          style={{
            background: "#10b981",
            color: "white",
            border: "none",
            borderRadius: 10,
            padding: "10px 14px",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: 8,
            fontWeight: 800,
          }}
        >
          <Plus style={{ width: 18, height: 18 }} />
          Add Expense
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
              placeholder="Search expenses..."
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
          <div style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            background: "#f8fafc",
            border: "1px solid #e2e8f0",
            borderRadius: 12,
            padding: "10px 12px",
            fontWeight: 900,
            color: "#0f172a"
          }}>
            <DollarSign style={{ width: 18, height: 18, color: "#10b981" }} />
            Total: KES {Number(total).toLocaleString()}
          </div>
          <button
            onClick={load}
            style={{
              background: "#f1f5f9",
              border: "1px solid #e2e8f0",
              borderRadius: 10,
              padding: "10px 12px",
              cursor: "pointer",
              fontWeight: 800,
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
          <div style={{ padding: 24, color: "#64748b" }}>Loading expenses...</div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead style={{ background: "#f8fafc" }}>
                <tr>
                  <th style={{ textAlign: "left", padding: 12, fontSize: 12, color: "#64748b", borderBottom: "1px solid #e2e8f0" }}>Date</th>
                  <th style={{ textAlign: "left", padding: 12, fontSize: 12, color: "#64748b", borderBottom: "1px solid #e2e8f0" }}>Category</th>
                  <th style={{ textAlign: "left", padding: 12, fontSize: 12, color: "#64748b", borderBottom: "1px solid #e2e8f0" }}>Description</th>
                  <th style={{ textAlign: "left", padding: 12, fontSize: 12, color: "#64748b", borderBottom: "1px solid #e2e8f0" }}>Payment</th>
                  <th style={{ textAlign: "right", padding: 12, fontSize: 12, color: "#64748b", borderBottom: "1px solid #e2e8f0" }}>Amount</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((x, idx) => (
                  <tr key={x.expense_id || x.id || idx}>
                    <td style={{ padding: 12, borderBottom: "1px solid #f1f5f9", color: "#0f172a" }}>
                      {x.expense_date ? new Date(x.expense_date).toLocaleDateString() : (x.created_at ? new Date(x.created_at).toLocaleDateString() : "—")}
                    </td>
                    <td style={{ padding: 12, borderBottom: "1px solid #f1f5f9", color: "#0f172a", fontWeight: 800 }}>{x.category || "—"}</td>
                    <td style={{ padding: 12, borderBottom: "1px solid #f1f5f9", color: "#0f172a" }}>{x.description || "—"}</td>
                    <td style={{ padding: 12, borderBottom: "1px solid #f1f5f9", color: "#0f172a" }}>{x.payment_method || "—"}</td>
                    <td style={{ padding: 12, borderBottom: "1px solid #f1f5f9", textAlign: "right", color: "#0f172a", fontWeight: 900 }}>KES {Number(x.amount || 0).toLocaleString()}</td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={5} style={{ padding: 20, color: "#64748b", textAlign: "center" }}>No expenses found.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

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
          <div style={{ width: "100%", maxWidth: 560, background: "white", borderRadius: 14, border: "1px solid #e2e8f0", boxShadow: "0 30px 60px rgba(0,0,0,0.25)" }}>
            <div style={{ padding: 16, borderBottom: "1px solid #e2e8f0", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div style={{ fontWeight: 900, color: "#0f172a" }}>Add Expense</div>
              <button
                onClick={() => setShowAdd(false)}
                style={{ background: "transparent", border: "none", cursor: "pointer", color: "#64748b", fontWeight: 900 }}
              >
                Close
              </button>
            </div>
            <form onSubmit={onCreate} style={{ padding: 16 }}>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
                <div>
                  <label style={{ fontSize: 12, color: "#64748b", fontWeight: 800 }}>Date</label>
                  <input
                    type="date"
                    value={form.expense_date}
                    onChange={(e) => setForm({ ...form, expense_date: e.target.value })}
                    required
                    style={{ width: "100%", padding: "10px 12px", border: "1px solid #cbd5e1", borderRadius: 10, outline: "none" }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: 12, color: "#64748b", fontWeight: 800 }}>Payment Method</label>
                  <select
                    value={form.payment_method}
                    onChange={(e) => setForm({ ...form, payment_method: e.target.value })}
                    style={{ width: "100%", padding: "10px 12px", border: "1px solid #cbd5e1", borderRadius: 10, outline: "none", background: "white" }}
                  >
                    <option value="cash">cash</option>
                    <option value="mpesa">mpesa</option>
                    <option value="bank">bank</option>
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: 12, color: "#64748b", fontWeight: 800 }}>Category</label>
                  <input
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    required
                    style={{ width: "100%", padding: "10px 12px", border: "1px solid #cbd5e1", borderRadius: 10, outline: "none" }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: 12, color: "#64748b", fontWeight: 800 }}>Amount</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.amount}
                    onChange={(e) => setForm({ ...form, amount: e.target.value })}
                    required
                    style={{ width: "100%", padding: "10px 12px", border: "1px solid #cbd5e1", borderRadius: 10, outline: "none" }}
                  />
                </div>
                <div style={{ gridColumn: "1 / -1" }}>
                  <label style={{ fontSize: 12, color: "#64748b", fontWeight: 800 }}>Description</label>
                  <input
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    style={{ width: "100%", padding: "10px 12px", border: "1px solid #cbd5e1", borderRadius: 10, outline: "none" }}
                  />
                </div>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 16 }}>
                <button
                  type="button"
                  onClick={() => setShowAdd(false)}
                  style={{ padding: "10px 14px", borderRadius: 10, border: "1px solid #e2e8f0", background: "#f8fafc", cursor: "pointer", fontWeight: 900, color: "#0f172a" }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  style={{ padding: "10px 14px", borderRadius: 10, border: "none", background: saving ? "#94a3b8" : "#10b981", cursor: saving ? "not-allowed" : "pointer", fontWeight: 900, color: "white" }}
                >
                  {saving ? "Saving..." : "Save Expense"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Expenses;
