import React, { useEffect, useMemo, useState } from "react";
import { debtAPI, customerAPI, gasAPI } from "../services/api";
import { CreditCard, Search, PlusCircle, Banknote, User, X, CheckCircle2, Trash2 } from "lucide-react";

const Debts = () => {
  const [debts, setDebts] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [gases, setGases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [query, setQuery] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [showPayment, setShowPayment] = useState(false);
  const [payingDebt, setPayingDebt] = useState(null);
  const [payAmount, setPayAmount] = useState("");
  const [payDate, setPayDate] = useState(new Date().toISOString().slice(0, 10));
  const [payMethod, setPayMethod] = useState("cash");
  const [saving, setSaving] = useState(false);

  const [showDelete, setShowDelete] = useState(false);
  const [deletingDebt, setDeletingDebt] = useState(null);
  const [deleteWarning, setDeleteWarning] = useState(null);

  const [debtForm, setDebtForm] = useState({
    customer_mode: "existing",
    customer_id: "",
    customer_name: "",
    phone: "",
    email: "",
    address: "",
    debt_type: "gas_debt",
    gas_id: "",
    debt_datetime: "",
    amount: "",
    due_date: "",
    notes: "",
  });

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [dRes, cRes, gRes] = await Promise.all([debtAPI.getAll(), customerAPI.getAll(), gasAPI.getAll()]);
      setDebts(Array.isArray(dRes.data) ? dRes.data : []);
      setCustomers(Array.isArray(cRes.data) ? cRes.data : []);
      setGases(Array.isArray(gRes.data) ? gRes.data : []);
    } catch (e) {
      setError(e?.response?.data?.message || e?.message || "Failed to load debts");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return debts;
    return debts.filter((d) => {
      const customer = String(d.customer_name || d.customer || "").toLowerCase();
      const gas = String(d.gas_name || "").toLowerCase();
      const status = String(d.status || d.payment_status || "").toLowerCase();
      return customer.includes(q) || gas.includes(q) || status.includes(q);
    });
  }, [debts, query]);

  const openPayment = (debt) => {
    setPayingDebt(debt);
    setPayAmount("");
    setPayDate(new Date().toISOString().slice(0, 10));
    setPayMethod("cash");
    setShowPayment(true);
  };

  const settleDebt = async (debt) => {
    const remaining = Number(debt.remaining_balance ?? debt.amount ?? 0);
    if (!remaining || remaining <= 0) return;
    setSaving(true);
    setError(null);
    try {
      const debtId = debt.debt_id || debt.id;
      await debtAPI.recordPayment(debtId, {
        debt_id: Number(debtId),
        amount_paid: remaining,
        payment_date: new Date().toISOString().slice(0, 10),
        payment_method: "cash",
        notes: "Manual clear",
      });
      await load();
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || "Failed to clear debt");
    } finally {
      setSaving(false);
    }
  };

  const openDelete = (debt) => {
    setDeletingDebt(debt);
    setDeleteWarning(null);
    setError(null);
    setShowDelete(true);
  };

  const closeDelete = () => {
    setShowDelete(false);
    setDeletingDebt(null);
    setDeleteWarning(null);
    setSaving(false);
  };

  const confirmDelete = async (force = false) => {
    if (!deletingDebt) return;
    setSaving(true);
    setError(null);
    try {
      const debtId = deletingDebt.debt_id || deletingDebt.id;
      await debtAPI.delete(debtId, force);
      closeDelete();
      await load();
    } catch (err) {
      if (err?.response?.status === 423) {
        setDeleteWarning(err.response.data);
      } else {
        setError(err?.response?.data?.message || err?.message || "Failed to delete debt");
      }
    } finally {
      setSaving(false);
    }
  };

  const openAdd = () => {
    setDebtForm({
      customer_mode: "existing",
      customer_id: "",
      customer_name: "",
      phone: "",
      email: "",
      address: "",
      debt_type: "gas_debt",
      gas_id: "",
      debt_datetime: "",
      amount: "",
      due_date: "",
      notes: "",
    });
    setError(null);
    setShowAdd(true);
  };

  const closeAdd = () => {
    setShowAdd(false);
    setSaving(false);
  };

  const buildNotes = (base) => {
    const gas = gases.find((g) => String(g.gas_id) === String(debtForm.gas_id));
    const dt = debtForm.debt_datetime ? new Date(debtForm.debt_datetime) : null;
    const time = dt ? dt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "";
    const parts = [
      debtForm.debt_type ? `DebtType: ${debtForm.debt_type}` : null,
      gas ? `Gas: ${gas.gas_name}` : null,
      time ? `Time: ${time}` : null,
    ].filter(Boolean);
    const prefix = parts.length ? parts.join(" | ") : "";
    const extra = base ? String(base).trim() : "";
    if (!prefix) return extra || null;
    if (!extra) return prefix;
    return `${prefix} | Notes: ${extra}`;
  };

  const parseGasFromNotes = (notes) => {
    if (!notes) return null;
    const m = String(notes).match(/Gas:\s*([^|]+)/i);
    return m ? m[1].trim() : null;
  };

  const submitDebt = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      let customerId = debtForm.customer_id;
      if (debtForm.customer_mode === "new") {
        const created = await customerAPI.create({
          customer_name: debtForm.customer_name,
          phone: debtForm.phone,
          email: debtForm.email,
          address: debtForm.address,
        });
        customerId = created?.data?.customerId;
      }

      if (!customerId) {
        throw new Error("Please select a customer or add a new one");
      }

      const debtDate = debtForm.debt_datetime
        ? new Date(debtForm.debt_datetime).toISOString().slice(0, 10)
        : new Date().toISOString().slice(0, 10);

      await debtAPI.create({
        customer_id: Number(customerId),
        total_debt_amount: Number(debtForm.amount),
        debt_date: debtDate,
        due_date: debtForm.due_date || null,
        notes: buildNotes(debtForm.notes),
      });

      closeAdd();
      await load();
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || "Failed to record debt");
    } finally {
      setSaving(false);
    }
  };

  const submitPayment = async (e) => {
    e.preventDefault();
    if (!payingDebt) return;
    setSaving(true);
    setError(null);
    try {
      const debtId = payingDebt.debt_id || payingDebt.id;
      await debtAPI.recordPayment(debtId, {
        debt_id: Number(debtId),
        amount_paid: Number(payAmount),
        payment_date: payDate,
        payment_method: payMethod,
      });
      setShowPayment(false);
      setPayingDebt(null);
      await load();
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || "Failed to record payment");
    } finally {
      setSaving(false);
    }
  };

  const totalOutstanding = useMemo(() => {
    return debts.reduce((sum, d) => sum + Number(d.amount || d.balance || 0), 0);
  }, [debts]);

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, color: "#0f172a" }}>Debt Management</h1>
          <p style={{ margin: "6px 0 0", color: "#64748b", fontSize: 14 }}>
            Track outstanding customer debts and record payments.
          </p>
        </div>
        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <button
            onClick={openAdd}
            style={{
              background: "#10b981",
              color: "white",
              border: "none",
              borderRadius: 12,
              padding: "10px 12px",
              cursor: "pointer",
              fontWeight: 900,
              display: "inline-flex",
              alignItems: "center",
              gap: 8
            }}
          >
            <PlusCircle style={{ width: 18, height: 18 }} />
            Add Debt
          </button>
          <div style={{
            background: "white",
            border: "1px solid #e2e8f0",
            borderRadius: 12,
            padding: "10px 12px",
            fontWeight: 800,
            color: "#0f172a",
            display: "flex",
            alignItems: "center",
            gap: 10
          }}>
            <CreditCard style={{ width: 18, height: 18, color: "#f59e0b" }} />
            Outstanding: KES {Number(totalOutstanding).toLocaleString()}
          </div>
        </div>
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
              placeholder="Search debts..."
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
              fontWeight: 700,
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
          <div style={{ padding: 24, color: "#64748b" }}>Loading debts...</div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead style={{ background: "#f8fafc" }}>
                <tr>
                  <th style={{ textAlign: "left", padding: 12, fontSize: 12, letterSpacing: 0.6, color: "#64748b", borderBottom: "1px solid #e2e8f0" }}>Customer</th>
                  <th style={{ textAlign: "left", padding: 12, fontSize: 12, letterSpacing: 0.6, color: "#64748b", borderBottom: "1px solid #e2e8f0" }}>Gas</th>
                  <th style={{ textAlign: "left", padding: 12, fontSize: 12, letterSpacing: 0.6, color: "#64748b", borderBottom: "1px solid #e2e8f0" }}>Date</th>
                  <th style={{ textAlign: "right", padding: 12, fontSize: 12, letterSpacing: 0.6, color: "#64748b", borderBottom: "1px solid #e2e8f0" }}>Amount</th>
                  <th style={{ textAlign: "left", padding: 12, fontSize: 12, letterSpacing: 0.6, color: "#64748b", borderBottom: "1px solid #e2e8f0" }}>Status</th>
                  <th style={{ textAlign: "right", padding: 12, fontSize: 12, letterSpacing: 0.6, color: "#64748b", borderBottom: "1px solid #e2e8f0" }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((d) => {
                  const status = String(d.status || d.payment_status || "pending").toLowerCase();
                  const badgeBg = status === "paid" ? "#dcfce7" : status === "partial" ? "#fef9c3" : "#fee2e2";
                  const badgeColor = status === "paid" ? "#166534" : status === "partial" ? "#854d0e" : "#991b1b";
                  const gasName = d.gas_name || parseGasFromNotes(d.notes) || "—";
                  return (
                    <tr key={d.debt_id || d.id}>
                      <td style={{ padding: 12, borderBottom: "1px solid #f1f5f9" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                          <div style={{ width: 34, height: 34, borderRadius: 10, background: "#e0f2fe", display: "flex", alignItems: "center", justifyContent: "center" }}>
                            <User style={{ width: 18, height: 18, color: "#0284c7" }} />
                          </div>
                          <div>
                            <div style={{ fontWeight: 800, color: "#0f172a" }}>{d.customer_name || "—"}</div>
                            <div style={{ fontSize: 12, color: "#64748b" }}>Debt ID: {d.debt_id || d.id}</div>
                          </div>
                        </div>
                      </td>
                      <td style={{ padding: 12, borderBottom: "1px solid #f1f5f9", color: "#0f172a" }}>{gasName}</td>
                      <td style={{ padding: 12, borderBottom: "1px solid #f1f5f9", color: "#0f172a" }}>{d.debt_date ? new Date(d.debt_date).toLocaleDateString() : (d.created_at ? new Date(d.created_at).toLocaleDateString() : "—")}</td>
                      <td style={{ padding: 12, borderBottom: "1px solid #f1f5f9", textAlign: "right", fontWeight: 800, color: "#0f172a" }}>KES {Number(d.amount || 0).toLocaleString()}</td>
                      <td style={{ padding: 12, borderBottom: "1px solid #f1f5f9" }}>
                        <span style={{ padding: "4px 8px", borderRadius: 999, background: badgeBg, color: badgeColor, fontSize: 12, fontWeight: 800, textTransform: "capitalize" }}>
                          {status}
                        </span>
                      </td>
                      <td style={{ padding: 12, borderBottom: "1px solid #f1f5f9", textAlign: "right" }}>
                        <div style={{ display: "inline-flex", gap: 8 }}>
                          <button
                            onClick={() => openPayment(d)}
                            style={{
                              background: "#0ea5e9",
                              color: "white",
                              border: "none",
                              borderRadius: 10,
                              padding: "8px 10px",
                              cursor: "pointer",
                              fontWeight: 800,
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 8
                            }}
                          >
                            <Banknote style={{ width: 16, height: 16 }} />
                            Payment
                          </button>
                          <button
                            onClick={() => settleDebt(d)}
                            disabled={saving || status === "paid" || status === "fully_paid"}
                            style={{
                              background: (saving || status === "paid" || status === "fully_paid") ? "#94a3b8" : "#10b981",
                              color: "white",
                              border: "none",
                              borderRadius: 10,
                              padding: "8px 10px",
                              cursor: (saving || status === "paid" || status === "fully_paid") ? "not-allowed" : "pointer",
                              fontWeight: 900,
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 8
                            }}
                          >
                            <CheckCircle2 style={{ width: 16, height: 16 }} />
                            Clear
                          </button>
                          <button
                            onClick={() => openDelete(d)}
                            style={{
                              background: "#fef2f2",
                              color: "#b91c1c",
                              border: "1px solid #fecaca",
                              borderRadius: 10,
                              padding: "8px 10px",
                              cursor: "pointer",
                              fontWeight: 900,
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 8
                            }}
                          >
                            <Trash2 style={{ width: 16, height: 16 }} />
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={6} style={{ padding: 20, color: "#64748b", textAlign: "center" }}>No debts found.</td>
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
          zIndex: 110
        }}>
          <div style={{ width: "100%", maxWidth: 720, background: "white", borderRadius: 14, border: "1px solid #e2e8f0", boxShadow: "0 30px 60px rgba(0,0,0,0.25)", overflow: "hidden" }}>
            <div style={{ padding: 16, borderBottom: "1px solid #e2e8f0", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div style={{ fontWeight: 900, color: "#0f172a" }}>Record Debt</div>
              <button onClick={() => setShowAdd(false)} style={{ background: "transparent", border: "none", cursor: "pointer", color: "#64748b" }} aria-label="Close">
                <X style={{ width: 20, height: 20 }} />
              </button>
            </div>

            <form onSubmit={submitDebt} style={{ padding: 16 }}>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
                <div style={{ gridColumn: "1 / -1" }}>
                  <label style={{ fontSize: 12, color: "#64748b", fontWeight: 900 }}>Customer Mode</label>
                  <select
                    value={debtForm.customer_mode}
                    onChange={(e) => setDebtForm((p) => ({ ...p, customer_mode: e.target.value }))}
                    style={{ width: "100%", padding: "10px 12px", border: "1px solid #cbd5e1", borderRadius: 10, outline: "none", background: "white" }}
                  >
                    <option value="existing">Select existing customer</option>
                    <option value="new">Add new customer</option>
                  </select>
                </div>

                {debtForm.customer_mode === "existing" ? (
                  <div style={{ gridColumn: "1 / -1" }}>
                    <label style={{ fontSize: 12, color: "#64748b", fontWeight: 900 }}>Customer</label>
                    <select
                      value={debtForm.customer_id}
                      onChange={(e) => setDebtForm((p) => ({ ...p, customer_id: e.target.value }))}
                      required
                      style={{ width: "100%", padding: "10px 12px", border: "1px solid #cbd5e1", borderRadius: 10, outline: "none", background: "white" }}
                    >
                      <option value="" disabled>Select customer</option>
                      {customers.map((c) => (
                        <option key={c.customer_id} value={c.customer_id}>{c.customer_name} ({c.phone || "—"})</option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <>
                    <div style={{ gridColumn: "1 / -1" }}>
                      <label style={{ fontSize: 12, color: "#64748b", fontWeight: 900 }}>Customer Name</label>
                      <input
                        value={debtForm.customer_name}
                        onChange={(e) => setDebtForm((p) => ({ ...p, customer_name: e.target.value }))}
                        required
                        style={{ width: "100%", padding: "10px 12px", border: "1px solid #cbd5e1", borderRadius: 10, outline: "none" }}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: 12, color: "#64748b", fontWeight: 900 }}>Phone</label>
                      <input
                        value={debtForm.phone}
                        onChange={(e) => setDebtForm((p) => ({ ...p, phone: e.target.value }))}
                        required
                        style={{ width: "100%", padding: "10px 12px", border: "1px solid #cbd5e1", borderRadius: 10, outline: "none" }}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: 12, color: "#64748b", fontWeight: 900 }}>Email</label>
                      <input
                        value={debtForm.email}
                        onChange={(e) => setDebtForm((p) => ({ ...p, email: e.target.value }))}
                        style={{ width: "100%", padding: "10px 12px", border: "1px solid #cbd5e1", borderRadius: 10, outline: "none" }}
                      />
                    </div>
                    <div style={{ gridColumn: "1 / -1" }}>
                      <label style={{ fontSize: 12, color: "#64748b", fontWeight: 900 }}>Address</label>
                      <input
                        value={debtForm.address}
                        onChange={(e) => setDebtForm((p) => ({ ...p, address: e.target.value }))}
                        style={{ width: "100%", padding: "10px 12px", border: "1px solid #cbd5e1", borderRadius: 10, outline: "none" }}
                      />
                    </div>
                  </>
                )}

                <div>
                  <label style={{ fontSize: 12, color: "#64748b", fontWeight: 900 }}>Debt Type</label>
                  <select
                    value={debtForm.debt_type}
                    onChange={(e) => setDebtForm((p) => ({ ...p, debt_type: e.target.value }))}
                    style={{ width: "100%", padding: "10px 12px", border: "1px solid #cbd5e1", borderRadius: 10, outline: "none", background: "white" }}
                  >
                    <option value="gas_debt">Gas debt</option>
                    <option value="loan">Loan</option>
                    <option value="service">Service</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: 12, color: "#64748b", fontWeight: 900 }}>Gas Type</label>
                  <select
                    value={debtForm.gas_id}
                    onChange={(e) => setDebtForm((p) => ({ ...p, gas_id: e.target.value }))}
                    style={{ width: "100%", padding: "10px 12px", border: "1px solid #cbd5e1", borderRadius: 10, outline: "none", background: "white" }}
                  >
                    <option value="">—</option>
                    {gases.map((g) => (
                      <option key={g.gas_id} value={g.gas_id}>{g.gas_name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ fontSize: 12, color: "#64748b", fontWeight: 900 }}>Date & Time</label>
                  <input
                    type="datetime-local"
                    value={debtForm.debt_datetime}
                    onChange={(e) => setDebtForm((p) => ({ ...p, debt_datetime: e.target.value }))}
                    style={{ width: "100%", padding: "10px 12px", border: "1px solid #cbd5e1", borderRadius: 10, outline: "none" }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: 12, color: "#64748b", fontWeight: 900 }}>Amount (KES)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={debtForm.amount}
                    onChange={(e) => setDebtForm((p) => ({ ...p, amount: e.target.value }))}
                    required
                    style={{ width: "100%", padding: "10px 12px", border: "1px solid #cbd5e1", borderRadius: 10, outline: "none" }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: 12, color: "#64748b", fontWeight: 900 }}>Due Date (optional)</label>
                  <input
                    type="date"
                    value={debtForm.due_date}
                    onChange={(e) => setDebtForm((p) => ({ ...p, due_date: e.target.value }))}
                    style={{ width: "100%", padding: "10px 12px", border: "1px solid #cbd5e1", borderRadius: 10, outline: "none" }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: 12, color: "#64748b", fontWeight: 900 }}>Notes (optional)</label>
                  <input
                    value={debtForm.notes}
                    onChange={(e) => setDebtForm((p) => ({ ...p, notes: e.target.value }))}
                    style={{ width: "100%", padding: "10px 12px", border: "1px solid #cbd5e1", borderRadius: 10, outline: "none" }}
                  />
                </div>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 16 }}>
                <button
                  type="button"
                  onClick={closeAdd}
                  style={{ padding: "10px 14px", borderRadius: 10, border: "1px solid #e2e8f0", background: "#f8fafc", cursor: "pointer", fontWeight: 900, color: "#0f172a" }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  style={{ padding: "10px 14px", borderRadius: 10, border: "none", background: saving ? "#94a3b8" : "#10b981", cursor: saving ? "not-allowed" : "pointer", fontWeight: 900, color: "white" }}
                >
                  {saving ? "Saving..." : "Save Debt"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showPayment && (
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
          <div style={{ width: "100%", maxWidth: 560, background: "white", borderRadius: 14, border: "1px solid #e2e8f0", boxShadow: "0 30px 60px rgba(0,0,0,0.25)", overflow: "hidden" }}>
            <div style={{ padding: 16, borderBottom: "1px solid #e2e8f0", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div style={{ fontWeight: 900, color: "#0f172a" }}>Record Payment</div>
              <button onClick={() => setShowPayment(false)} style={{ background: "transparent", border: "none", cursor: "pointer", color: "#64748b" }} aria-label="Close">
                <X style={{ width: 20, height: 20 }} />
              </button>
            </div>
            <form onSubmit={submitPayment} style={{ padding: 16 }}>
              <div style={{ marginBottom: 12, color: "#0f172a", fontWeight: 800 }}>
                Customer: {payingDebt?.customer_name || "—"}
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12, marginBottom: 12 }}>
                <div>
                  <label style={{ fontSize: 12, color: "#64748b", fontWeight: 800 }}>Payment Date</label>
                  <input
                    value={payDate}
                    onChange={(e) => setPayDate(e.target.value)}
                    type="date"
                    required
                    style={{ width: "100%", padding: "10px 12px", border: "1px solid #cbd5e1", borderRadius: 10, outline: "none" }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: 12, color: "#64748b", fontWeight: 800 }}>Payment Method</label>
                  <select
                    value={payMethod}
                    onChange={(e) => setPayMethod(e.target.value)}
                    style={{ width: "100%", padding: "10px 12px", border: "1px solid #cbd5e1", borderRadius: 10, outline: "none", background: "white" }}
                  >
                    <option value="cash">cash</option>
                    <option value="mobile_money">mobile_money</option>
                    <option value="bank_transfer">bank_transfer</option>
                    <option value="other">other</option>
                  </select>
                </div>
              </div>
              <label style={{ fontSize: 12, color: "#64748b", fontWeight: 800 }}>Amount</label>
              <input
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
                type="number"
                step="0.01"
                min="0"
                required
                style={{ width: "100%", padding: "10px 12px", border: "1px solid #cbd5e1", borderRadius: 10, outline: "none" }}
              />

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 16 }}>
                <button
                  type="button"
                  onClick={() => setShowPayment(false)}
                  style={{ padding: "10px 14px", borderRadius: 10, border: "1px solid #e2e8f0", background: "#f8fafc", cursor: "pointer", fontWeight: 800, color: "#0f172a" }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  style={{ padding: "10px 14px", borderRadius: 10, border: "none", background: saving ? "#94a3b8" : "#0ea5e9", cursor: saving ? "not-allowed" : "pointer", fontWeight: 900, color: "white" }}
                >
                  {saving ? "Saving..." : "Save Payment"}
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
          <div style={{ width: "100%", maxWidth: 560, background: "white", borderRadius: 14, border: "1px solid #e2e8f0", boxShadow: "0 30px 60px rgba(0,0,0,0.25)", overflow: "hidden" }}>
            <div style={{ padding: 16, borderBottom: "1px solid #e2e8f0", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div style={{ fontWeight: 900, color: "#0f172a" }}>Delete Debt</div>
              <button onClick={closeDelete} style={{ background: "transparent", border: "none", cursor: "pointer", color: "#64748b" }} aria-label="Close">
                <X style={{ width: 20, height: 20 }} />
              </button>
            </div>
            <div style={{ padding: 16 }}>
              <div style={{ fontWeight: 900, color: "#0f172a", marginBottom: 6 }}>{deletingDebt?.customer_name || "—"}</div>
              <div style={{ fontSize: 13, color: "#64748b", fontWeight: 700, marginBottom: 12 }}>
                This deletes the debt record from the database.
              </div>

              {deleteWarning && (
                <div style={{
                  border: "1px solid #fde68a",
                  background: "#fffbeb",
                  color: "#92400e",
                  padding: 12,
                  borderRadius: 12,
                  fontSize: 13,
                  fontWeight: 800,
                  marginBottom: 12
                }}>
                  {deleteWarning.message}
                </div>
              )}

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
                <button
                  type="button"
                  onClick={closeDelete}
                  style={{ padding: "10px 14px", borderRadius: 10, border: "1px solid #e2e8f0", background: "#f8fafc", cursor: "pointer", fontWeight: 900, color: "#0f172a" }}
                >
                  Cancel
                </button>
                {!deleteWarning ? (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => confirmDelete(false)}
                    style={{ padding: "10px 14px", borderRadius: 10, border: "none", background: saving ? "#94a3b8" : "#ef4444", cursor: saving ? "not-allowed" : "pointer", fontWeight: 900, color: "white" }}
                  >
                    {saving ? "Deleting..." : "Delete"}
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => confirmDelete(true)}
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
    </div>
  );
};

export default Debts;
