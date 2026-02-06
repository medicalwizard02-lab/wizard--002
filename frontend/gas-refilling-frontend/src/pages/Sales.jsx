import React, { useState, useEffect } from "react";
import { salesAPI, gasAPI, customerAPI } from "../services/api";
import { ShoppingCart, Plus, Search, Calendar, CheckCircle2, X, Trash2 } from "lucide-react";

const Sales = () => {
  const [sales, setSales] = useState([]);
  const [gases, setGases] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showSaleForm, setShowSaleForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  const [query, setQuery] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const [saleForm, setSaleForm] = useState({
    sale_date: new Date().toISOString().slice(0, 10),
    customer_id: "",
    gas_id: "",
    quantity: 1,
    unit_price: "",
    payment_status: "paid",
    amount_paid: "",
    notes: "",
  });

  const [showDelete, setShowDelete] = useState(false);
  const [deletingSale, setDeletingSale] = useState(null);
  const [deleteWarning, setDeleteWarning] = useState(null);

  const [showPaymentEdit, setShowPaymentEdit] = useState(false);
  const [editingSale, setEditingSale] = useState(null);
  const [paymentEdit, setPaymentEdit] = useState({
    payment_status: "paid",
    amount_paid: "",
    payment_date: new Date().toISOString().slice(0, 10),
    payment_method: "cash",
    notes: "",
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setError(null);
      const [salesRes, gasesRes, customersRes] = await Promise.all([
        salesAPI.getAll(),
        gasAPI.getAll(),
        customerAPI.getAll()
      ]);
      setSales(salesRes.data);
      setGases(gasesRes.data);
      setCustomers(customersRes.data);
    } catch (error) {
      setError(error?.response?.data?.message || error?.message || "Error loading sales data");
    } finally {
      setLoading(false);
    }
  };

  const loadSalesByRange = async () => {
    if (!startDate || !endDate) return;
    setLoading(true);
    setError(null);
    try {
      const res = await salesAPI.getByDateRange(startDate, endDate);
      setSales(Array.isArray(res.data) ? res.data : []);
    } catch (e) {
      setError(e?.response?.data?.message || e?.message || "Failed to retrieve sales history");
    } finally {
      setLoading(false);
    }
  };

  const openNewSale = () => {
    setSaleForm({
      sale_date: new Date().toISOString().slice(0, 10),
      customer_id: "",
      gas_id: "",
      quantity: 1,
      unit_price: "",
      payment_status: "paid",
      amount_paid: "",
      notes: "",
    });
    setError(null);
    setShowSaleForm(true);
  };

  const closeNewSale = () => {
    setShowSaleForm(false);
    setSaving(false);
  };

  const getSelectedGas = () => gases.find((g) => String(g.gas_id) === String(saleForm.gas_id));

  const getDefaultUnitPrice = () => {
    const g = getSelectedGas();
    if (!g) return "";
    const price = Number(g.price_per_kg || 0) * Number(g.weight_kg || 0);
    return price ? String(price) : "";
  };

  const totalAmount = () => {
    const qty = Number(saleForm.quantity || 0);
    const unit = Number(saleForm.unit_price || 0);
    return qty * unit;
  };

  const onChangeGas = (gasId) => {
    setSaleForm((p) => {
      const next = { ...p, gas_id: gasId };
      if (!p.unit_price) {
        const g = gases.find((x) => String(x.gas_id) === String(gasId));
        const price = g ? Number(g.price_per_kg || 0) * Number(g.weight_kg || 0) : 0;
        if (price) next.unit_price = String(price);
      }
      return next;
    });
  };

  const submitSale = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const payload = {
        sale_date: saleForm.sale_date,
        customer_id: saleForm.customer_id || null,
        gas_id: Number(saleForm.gas_id),
        quantity: Number(saleForm.quantity),
        unit_price: Number(saleForm.unit_price),
        total_amount: Number(totalAmount()),
        payment_status: saleForm.payment_status,
        amount_paid: saleForm.payment_status === "partial" ? Number(saleForm.amount_paid) : undefined,
        notes: saleForm.notes || undefined,
      };
      await salesAPI.create(payload);
      closeNewSale();
      await loadData();
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || "Failed to record sale");
    } finally {
      setSaving(false);
    }
  };

  const openPaymentModal = (sale) => {
    setEditingSale(sale);
    setPaymentEdit({
      payment_status: "paid",
      amount_paid: "",
      payment_date: new Date().toISOString().slice(0, 10),
      payment_method: "cash",
      notes: "",
    });
    setError(null);
    setShowPaymentEdit(true);
  };

  const closePaymentModal = () => {
    setShowPaymentEdit(false);
    setEditingSale(null);
    setSaving(false);
  };

  const openDeleteModal = (sale) => {
    setDeletingSale(sale);
    setDeleteWarning(null);
    setError(null);
    setShowDelete(true);
  };

  const closeDeleteModal = () => {
    setShowDelete(false);
    setDeletingSale(null);
    setDeleteWarning(null);
    setSaving(false);
  };

  const confirmDelete = async () => {
    if (!deletingSale) return;
    setSaving(true);
    setError(null);
    try {
      await salesAPI.delete(deletingSale.sale_id);
      closeDeleteModal();
      await loadData();
    } catch (err) {
      if (err?.response?.status === 423) {
        setDeleteWarning(err.response.data);
      } else {
        setError(err?.response?.data?.message || err?.message || "Failed to delete sale");
      }
    } finally {
      setSaving(false);
    }
  };

  const submitPaymentEdit = async (e) => {
    e.preventDefault();
    if (!editingSale) return;
    setSaving(true);
    setError(null);
    try {
      await salesAPI.updatePayment(editingSale.sale_id, {
        payment_status: paymentEdit.payment_status,
        amount_paid: paymentEdit.payment_status === "partial" ? Number(paymentEdit.amount_paid) : undefined,
        payment_date: paymentEdit.payment_date,
        payment_method: paymentEdit.payment_method,
        notes: paymentEdit.notes || undefined,
      });
      closePaymentModal();
      await loadData();
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || "Failed to update payment status");
    } finally {
      setSaving(false);
    }
  };

  const filteredSales = sales.filter((s) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    const customer = String(s.customer_name || "").toLowerCase();
    const gas = String(s.gas_name || "").toLowerCase();
    const status = String(s.payment_status || "").toLowerCase();
    return customer.includes(q) || gas.includes(q) || status.includes(q);
  });

  return (
    <div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "24px" }}>
          <h1 style={{ fontSize: "24px", fontWeight: "bold", color: "#1f2937" }}>
            Sales Management
          </h1>
          <button
            onClick={openNewSale}
            style={{
              backgroundColor: "#10b981",
              color: "white",
              padding: "10px 16px",
              borderRadius: "8px",
              border: "none",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "8px"
            }}
          >
            <Plus style={{ width: "20px", height: "20px" }} />
            New Sale
          </button>
        </div>

        {error && (
          <div style={{
            backgroundColor: "#fef2f2",
            border: "1px solid #fecaca",
            color: "#b91c1c",
            padding: "12px 14px",
            borderRadius: "10px",
            marginBottom: "16px",
            fontSize: "14px",
            fontWeight: "600"
          }}>
            {error}
          </div>
        )}

        {loading ? (
          <div style={{ textAlign: "center", padding: "40px" }}>
            <div style={{ fontSize: "18px", color: "#6b7280" }}>Loading...</div>
          </div>
        ) : (
          <div style={{ backgroundColor: "white", borderRadius: "12px", boxShadow: "0 1px 3px rgba(0,0,0,0.1)", overflow: "hidden" }}>
            <div style={{ padding: "20px", borderBottom: "1px solid #e5e7eb" }}>
              <div style={{ display: "flex", gap: "16px", alignItems: "center" }}>
                <div style={{ flex: 1, position: "relative" }}>
                  <Search style={{ position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)", width: "20px", height: "20px", color: "#6b7280" }} />
                  <input
                    type="text"
                    placeholder="Search sales..."
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "10px 12px 10px 40px",
                      border: "1px solid #d1d5db",
                      borderRadius: "8px",
                      fontSize: "14px"
                    }}
                  />
                </div>
                <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                  <Calendar style={{ width: "20px", height: "20px", color: "#6b7280" }} />
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    style={{
                      padding: "10px 12px",
                      border: "1px solid #d1d5db",
                      borderRadius: "8px",
                      fontSize: "14px"
                    }}
                  />
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    style={{
                      padding: "10px 12px",
                      border: "1px solid #d1d5db",
                      borderRadius: "8px",
                      fontSize: "14px"
                    }}
                  />
                  <button
                    onClick={loadSalesByRange}
                    disabled={!startDate || !endDate}
                    style={{
                      padding: "10px 12px",
                      border: "1px solid #d1d5db",
                      borderRadius: "8px",
                      fontSize: "14px",
                      backgroundColor: (!startDate || !endDate) ? "#f3f4f6" : "#0ea5e9",
                      color: (!startDate || !endDate) ? "#6b7280" : "white",
                      cursor: (!startDate || !endDate) ? "not-allowed" : "pointer",
                      fontWeight: 700
                    }}
                  >
                    History
                  </button>
                  <button
                    onClick={loadData}
                    style={{
                      padding: "10px 12px",
                      border: "1px solid #d1d5db",
                      borderRadius: "8px",
                      fontSize: "14px",
                      backgroundColor: "#f3f4f6",
                      color: "#111827",
                      cursor: "pointer",
                      fontWeight: 700
                    }}
                  >
                    All
                  </button>
                </div>
              </div>
            </div>

            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead style={{ backgroundColor: "#f9fafb" }}>
                  <tr>
                    <th style={{ padding: "12px", textAlign: "left", fontSize: "12px", fontWeight: "600", color: "#6b7280", borderBottom: "1px solid #e5e7eb" }}>Date</th>
                    <th style={{ padding: "12px", textAlign: "left", fontSize: "12px", fontWeight: "600", color: "#6b7280", borderBottom: "1px solid #e5e7eb" }}>Customer</th>
                    <th style={{ padding: "12px", textAlign: "left", fontSize: "12px", fontWeight: "600", color: "#6b7280", borderBottom: "1px solid #e5e7eb" }}>Gas Type</th>
                    <th style={{ padding: "12px", textAlign: "left", fontSize: "12px", fontWeight: "600", color: "#6b7280", borderBottom: "1px solid #e5e7eb" }}>Quantity</th>
                    <th style={{ padding: "12px", textAlign: "left", fontSize: "12px", fontWeight: "600", color: "#6b7280", borderBottom: "1px solid #e5e7eb" }}>Total</th>
                    <th style={{ padding: "12px", textAlign: "left", fontSize: "12px", fontWeight: "600", color: "#6b7280", borderBottom: "1px solid #e5e7eb" }}>Status</th>
                    <th style={{ padding: "12px", textAlign: "right", fontSize: "12px", fontWeight: "600", color: "#6b7280", borderBottom: "1px solid #e5e7eb" }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredSales.map((sale) => (
                    <tr key={sale.sale_id}>
                      <td style={{ padding: "12px", fontSize: "14px", color: "#1f2937", borderBottom: "1px solid #f3f4f6" }}>
                        {new Date(sale.sale_date).toLocaleDateString()}
                      </td>
                      <td style={{ padding: "12px", fontSize: "14px", color: "#1f2937", borderBottom: "1px solid #f3f4f6" }}>
                        {sale.customer_name || "Walk-in"}
                      </td>
                      <td style={{ padding: "12px", fontSize: "14px", color: "#1f2937", borderBottom: "1px solid #f3f4f6" }}>
                        {sale.gas_name}
                      </td>
                      <td style={{ padding: "12px", fontSize: "14px", color: "#1f2937", borderBottom: "1px solid #f3f4f6" }}>
                        {sale.quantity}
                      </td>
                      <td style={{ padding: "12px", fontSize: "14px", fontWeight: "600", color: "#1f2937", borderBottom: "1px solid #f3f4f6" }}>
                        KES {sale.total_amount}
                      </td>
                      <td style={{ padding: "12px", borderBottom: "1px solid #f3f4f6" }}>
                        <span style={{
                          padding: "4px 8px",
                          borderRadius: "4px",
                          fontSize: "12px",
                          fontWeight: "500",
                          backgroundColor: sale.payment_status === "paid" ? "#d1fae5" : "#fef3c7",
                          color: sale.payment_status === "paid" ? "#065f46" : "#92400e"
                        }}>
                          {sale.payment_status}
                        </span>
                      </td>
                      <td style={{ padding: "12px", borderBottom: "1px solid #f3f4f6", textAlign: "right" }}>
                        <div style={{ display: "inline-flex", gap: 8, alignItems: "center" }}>
                          {sale.payment_status !== "paid" ? (
                            <button
                              onClick={() => openPaymentModal(sale)}
                              style={{
                                padding: "8px 10px",
                                borderRadius: "8px",
                                border: "none",
                                backgroundColor: "#10b981",
                                color: "white",
                                cursor: "pointer",
                                fontSize: "12px",
                                fontWeight: 800,
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "6px"
                              }}
                            >
                              <CheckCircle2 style={{ width: "16px", height: "16px" }} />
                              Update
                            </button>
                          ) : (
                            <span style={{ color: "#9ca3af", fontSize: "12px" }}>—</span>
                          )}
                          <button
                            onClick={() => openDeleteModal(sale)}
                            style={{
                              padding: "8px 10px",
                              borderRadius: "8px",
                              border: "1px solid #fecaca",
                              backgroundColor: "#fef2f2",
                              color: "#b91c1c",
                              cursor: "pointer",
                              fontSize: "12px",
                              fontWeight: 900,
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "6px"
                            }}
                          >
                            <Trash2 style={{ width: "16px", height: "16px" }} />
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {showSaleForm && (
          <div style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(15, 23, 42, 0.55)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
            zIndex: 100
          }}>
            <div style={{
              width: "100%",
              maxWidth: "720px",
              backgroundColor: "white",
              borderRadius: "14px",
              border: "1px solid #e5e7eb",
              boxShadow: "0 30px 60px rgba(0,0,0,0.25)",
              overflow: "hidden"
            }}>
              <div style={{
                padding: "14px 16px",
                borderBottom: "1px solid #e5e7eb",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between"
              }}>
                <div style={{ fontWeight: 900, color: "#0f172a" }}>Record Sale</div>
                <button
                  type="button"
                  onClick={closeNewSale}
                  style={{ background: "transparent", border: "none", cursor: "pointer", color: "#64748b" }}
                  aria-label="Close"
                >
                  <X style={{ width: 20, height: 20 }} />
                </button>
              </div>

              <form onSubmit={submitSale} style={{ padding: 16 }}>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
                  <div>
                    <label style={{ display: "block", fontSize: 12, color: "#64748b", fontWeight: 900, marginBottom: 6 }}>Sale Date</label>
                    <input
                      type="date"
                      value={saleForm.sale_date}
                      onChange={(e) => setSaleForm((p) => ({ ...p, sale_date: e.target.value }))}
                      required
                      style={{ width: "100%", padding: "10px 12px", border: "1px solid #cbd5e1", borderRadius: 10, outline: "none" }}
                    />
                  </div>

                  <div>
                    <label style={{ display: "block", fontSize: 12, color: "#64748b", fontWeight: 900, marginBottom: 6 }}>Customer</label>
                    <select
                      value={saleForm.customer_id}
                      onChange={(e) => setSaleForm((p) => ({ ...p, customer_id: e.target.value }))}
                      style={{ width: "100%", padding: "10px 12px", border: "1px solid #cbd5e1", borderRadius: 10, outline: "none", background: "white" }}
                    >
                      <option value="">Walk-in</option>
                      {customers.map((c) => (
                        <option key={c.customer_id} value={c.customer_id}>{c.customer_name}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label style={{ display: "block", fontSize: 12, color: "#64748b", fontWeight: 900, marginBottom: 6 }}>Gas Type</label>
                    <select
                      value={saleForm.gas_id}
                      onChange={(e) => onChangeGas(e.target.value)}
                      required
                      style={{ width: "100%", padding: "10px 12px", border: "1px solid #cbd5e1", borderRadius: 10, outline: "none", background: "white" }}
                    >
                      <option value="" disabled>Select gas</option>
                      {gases.map((g) => (
                        <option key={g.gas_id} value={g.gas_id}>{g.gas_name}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label style={{ display: "block", fontSize: 12, color: "#64748b", fontWeight: 900, marginBottom: 6 }}>Quantity (cylinders)</label>
                    <input
                      type="number"
                      min="1"
                      step="1"
                      value={saleForm.quantity}
                      onChange={(e) => setSaleForm((p) => ({ ...p, quantity: e.target.value }))}
                      required
                      style={{ width: "100%", padding: "10px 12px", border: "1px solid #cbd5e1", borderRadius: 10, outline: "none" }}
                    />
                  </div>

                  <div>
                    <label style={{ display: "block", fontSize: 12, color: "#64748b", fontWeight: 900, marginBottom: 6 }}>Unit Price (KES)</label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={saleForm.unit_price}
                      onFocus={() => {
                        if (!saleForm.unit_price) {
                          setSaleForm((p) => ({ ...p, unit_price: getDefaultUnitPrice() }));
                        }
                      }}
                      onChange={(e) => setSaleForm((p) => ({ ...p, unit_price: e.target.value }))}
                      required
                      style={{ width: "100%", padding: "10px 12px", border: "1px solid #cbd5e1", borderRadius: 10, outline: "none" }}
                    />
                  </div>

                  <div>
                    <label style={{ display: "block", fontSize: 12, color: "#64748b", fontWeight: 900, marginBottom: 6 }}>Payment Status</label>
                    <select
                      value={saleForm.payment_status}
                      onChange={(e) => setSaleForm((p) => ({ ...p, payment_status: e.target.value }))}
                      style={{ width: "100%", padding: "10px 12px", border: "1px solid #cbd5e1", borderRadius: 10, outline: "none", background: "white" }}
                    >
                      <option value="paid">paid</option>
                      <option value="partial">partial</option>
                      <option value="debt">debt</option>
                    </select>
                  </div>

                  {saleForm.payment_status === "partial" && (
                    <div>
                      <label style={{ display: "block", fontSize: 12, color: "#64748b", fontWeight: 900, marginBottom: 6 }}>Amount Paid (KES)</label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={saleForm.amount_paid}
                        onChange={(e) => setSaleForm((p) => ({ ...p, amount_paid: e.target.value }))}
                        required
                        style={{ width: "100%", padding: "10px 12px", border: "1px solid #cbd5e1", borderRadius: 10, outline: "none" }}
                      />
                    </div>
                  )}

                  <div style={{ gridColumn: "1 / -1" }}>
                    <div style={{
                      background: "#f8fafc",
                      border: "1px solid #e2e8f0",
                      borderRadius: 12,
                      padding: "12px 14px",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center"
                    }}>
                      <div style={{ color: "#64748b", fontSize: 13, fontWeight: 800 }}>Total Amount</div>
                      <div style={{ color: "#0f172a", fontSize: 16, fontWeight: 900 }}>KES {Number(totalAmount() || 0).toLocaleString()}</div>
                    </div>
                  </div>
                </div>

                <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 16 }}>
                  <button
                    type="button"
                    onClick={closeNewSale}
                    style={{ padding: "10px 14px", borderRadius: 10, border: "1px solid #e2e8f0", background: "#f8fafc", cursor: "pointer", fontWeight: 900, color: "#0f172a" }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    style={{ padding: "10px 14px", borderRadius: 10, border: "none", background: saving ? "#94a3b8" : "#10b981", cursor: saving ? "not-allowed" : "pointer", fontWeight: 900, color: "white" }}
                  >
                    {saving ? "Saving..." : "Save Sale"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {showPaymentEdit && (
          <div style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(15, 23, 42, 0.55)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
            zIndex: 110
          }}>
            <div style={{
              width: "100%",
              maxWidth: "560px",
              backgroundColor: "white",
              borderRadius: "14px",
              border: "1px solid #e5e7eb",
              boxShadow: "0 30px 60px rgba(0,0,0,0.25)",
              overflow: "hidden"
            }}>
              <div style={{
                padding: "14px 16px",
                borderBottom: "1px solid #e5e7eb",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between"
              }}>
                <div style={{ fontWeight: 900, color: "#0f172a" }}>Update Payment</div>
                <button
                  type="button"
                  onClick={closePaymentModal}
                  style={{ background: "transparent", border: "none", cursor: "pointer", color: "#64748b" }}
                  aria-label="Close"
                >
                  <X style={{ width: 20, height: 20 }} />
                </button>
              </div>

              <form onSubmit={submitPaymentEdit} style={{ padding: 16 }}>
                <div style={{ marginBottom: 12, fontSize: 14, color: "#0f172a", fontWeight: 900 }}>
                  Sale: {editingSale?.customer_name || "Walk-in"} • {editingSale?.gas_name}
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
                  <div>
                    <label style={{ display: "block", fontSize: 12, color: "#64748b", fontWeight: 900, marginBottom: 6 }}>Payment Status</label>
                    <select
                      value={paymentEdit.payment_status}
                      onChange={(e) => setPaymentEdit((p) => ({ ...p, payment_status: e.target.value }))}
                      style={{ width: "100%", padding: "10px 12px", border: "1px solid #cbd5e1", borderRadius: 10, outline: "none", background: "white" }}
                    >
                      <option value="paid">paid</option>
                      <option value="partial">partial</option>
                      <option value="debt">debt</option>
                    </select>
                  </div>
                  <div>
                    <label style={{ display: "block", fontSize: 12, color: "#64748b", fontWeight: 900, marginBottom: 6 }}>Payment Date</label>
                    <input
                      type="date"
                      value={paymentEdit.payment_date}
                      onChange={(e) => setPaymentEdit((p) => ({ ...p, payment_date: e.target.value }))}
                      required
                      style={{ width: "100%", padding: "10px 12px", border: "1px solid #cbd5e1", borderRadius: 10, outline: "none" }}
                    />
                  </div>
                  <div>
                    <label style={{ display: "block", fontSize: 12, color: "#64748b", fontWeight: 900, marginBottom: 6 }}>Payment Method</label>
                    <select
                      value={paymentEdit.payment_method}
                      onChange={(e) => setPaymentEdit((p) => ({ ...p, payment_method: e.target.value }))}
                      style={{ width: "100%", padding: "10px 12px", border: "1px solid #cbd5e1", borderRadius: 10, outline: "none", background: "white" }}
                    >
                      <option value="cash">cash</option>
                      <option value="mobile_money">mobile_money</option>
                      <option value="bank_transfer">bank_transfer</option>
                      <option value="other">other</option>
                    </select>
                  </div>
                  {paymentEdit.payment_status === "partial" && (
                    <div>
                      <label style={{ display: "block", fontSize: 12, color: "#64748b", fontWeight: 900, marginBottom: 6 }}>Amount Paid (KES)</label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={paymentEdit.amount_paid}
                        onChange={(e) => setPaymentEdit((p) => ({ ...p, amount_paid: e.target.value }))}
                        required
                        style={{ width: "100%", padding: "10px 12px", border: "1px solid #cbd5e1", borderRadius: 10, outline: "none" }}
                      />
                    </div>
                  )}
                </div>

                <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 16 }}>
                  <button
                    type="button"
                    onClick={closePaymentModal}
                    style={{ padding: "10px 14px", borderRadius: 10, border: "1px solid #e2e8f0", background: "#f8fafc", cursor: "pointer", fontWeight: 900, color: "#0f172a" }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    style={{ padding: "10px 14px", borderRadius: 10, border: "none", background: saving ? "#94a3b8" : "#10b981", cursor: saving ? "not-allowed" : "pointer", fontWeight: 900, color: "white" }}
                  >
                    {saving ? "Saving..." : "Save"}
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
            backgroundColor: "rgba(15, 23, 42, 0.55)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
            zIndex: 120
          }}>
            <div style={{
              width: "100%",
              maxWidth: "560px",
              backgroundColor: "white",
              borderRadius: "14px",
              border: "1px solid #e5e7eb",
              boxShadow: "0 30px 60px rgba(0,0,0,0.25)",
              overflow: "hidden"
            }}>
              <div style={{
                padding: "14px 16px",
                borderBottom: "1px solid #e5e7eb",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between"
              }}>
                <div style={{ fontWeight: 900, color: "#0f172a" }}>Delete Sale</div>
                <button
                  type="button"
                  onClick={closeDeleteModal}
                  style={{ background: "transparent", border: "none", cursor: "pointer", color: "#64748b" }}
                  aria-label="Close"
                >
                  <X style={{ width: 20, height: 20 }} />
                </button>
              </div>

              <div style={{ padding: 16 }}>
                <div style={{ fontWeight: 900, color: "#0f172a", marginBottom: 6 }}>
                  {deletingSale?.customer_name || "Walk-in"} • {deletingSale?.gas_name}
                </div>
                <div style={{ fontSize: 13, color: "#64748b", fontWeight: 700, marginBottom: 12 }}>
                  This will delete the sale from the database and restore gas stock automatically.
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
                    onClick={closeDeleteModal}
                    style={{ padding: "10px 14px", borderRadius: 10, border: "1px solid #e2e8f0", background: "#f8fafc", cursor: "pointer", fontWeight: 900, color: "#0f172a" }}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={saving || !!deleteWarning}
                    onClick={confirmDelete}
                    style={{ padding: "10px 14px", borderRadius: 10, border: "none", background: (saving || !!deleteWarning) ? "#94a3b8" : "#ef4444", cursor: (saving || !!deleteWarning) ? "not-allowed" : "pointer", fontWeight: 900, color: "white" }}
                  >
                    {saving ? "Deleting..." : "Delete"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
    </div>
  );
};

export default Sales;
