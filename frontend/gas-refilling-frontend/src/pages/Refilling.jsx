import React, { useEffect, useMemo, useState } from "react";
import { refillingAPI, gasAPI } from "../services/api";
import { RefreshCw, ArrowRightCircle, ArrowLeftCircle, Plus, Trash2, X } from "lucide-react";

const TabButton = ({ active, onClick, children }) => (
  <button
    onClick={onClick}
    style={{
      padding: "10px 12px",
      borderRadius: 10,
      border: "1px solid #e2e8f0",
      background: active ? "#0ea5e9" : "#f8fafc",
      color: active ? "white" : "#0f172a",
      cursor: "pointer",
      fontWeight: 800
    }}
  >
    {children}
  </button>
);

const Refilling = () => {
  const [tab, setTab] = useState("pending");
  const [sent, setSent] = useState([]);
  const [received, setReceived] = useState([]);
  const [pending, setPending] = useState([]);
  const [gases, setGases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  const [showDelete, setShowDelete] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteWarning, setDeleteWarning] = useState(null);

  const [showSend, setShowSend] = useState(false);
  const [showReceive, setShowReceive] = useState(false);

  const [sendForm, setSendForm] = useState({
    send_date: new Date().toISOString().slice(0, 10),
    supplier_name: "",
    expected_return_date: "",
    notes: "",
    items: [{ gas_id: "", quantity_sent: "" }],
  });

  const [receiveForm, setReceiveForm] = useState({
    receive_date: new Date().toISOString().slice(0, 10),
    condition_notes: "",
    items: [],
  });

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [sRes, rRes, pRes, gRes] = await Promise.all([
        refillingAPI.getAllSent(),
        refillingAPI.getAllReceived(),
        refillingAPI.getPending(),
        gasAPI.getAll(),
      ]);
      setSent(Array.isArray(sRes.data) ? sRes.data : []);
      setReceived(Array.isArray(rRes.data) ? rRes.data : []);
      setPending(Array.isArray(pRes.data) ? pRes.data : []);
      setGases(Array.isArray(gRes.data) ? gRes.data : []);
    } catch (e) {
      setError(e?.response?.data?.message || e?.message || "Failed to load refilling data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const data = tab === "sent" ? sent : tab === "received" ? received : pending;

  const openDelete = (row) => {
    setDeleteTarget(row);
    setDeleteWarning(null);
    setError(null);
    setShowDelete(true);
  };

  const closeDelete = () => {
    setShowDelete(false);
    setDeleteTarget(null);
    setDeleteWarning(null);
    setSaving(false);
  };

  const doDelete = async (force = false) => {
    if (!deleteTarget) return;
    setSaving(true);
    setError(null);
    try {
      if (deleteTarget._type === "received") {
        await refillingAPI.deleteReceived(deleteTarget.received_id);
      } else if (deleteTarget._type === "sent") {
        await refillingAPI.deleteSent(deleteTarget.sent_id, force);
      }

      closeDelete();
      await load();
    } catch (err) {
      if (err?.response?.status === 423) {
        setDeleteWarning(err.response.data);
      } else {
        setError(err?.response?.data?.message || err?.message || "Failed to delete record");
      }
    } finally {
      setSaving(false);
    }
  };

  const openSend = () => {
    setSendForm({
      send_date: new Date().toISOString().slice(0, 10),
      supplier_name: "",
      expected_return_date: "",
      notes: "",
      items: [{ gas_id: "", quantity_sent: "" }],
    });
    setError(null);
    setShowSend(true);
  };

  const closeSend = () => {
    setShowSend(false);
    setSaving(false);
  };

  const openReceive = () => {
    const items = pending.map((p) => ({
      sent_id: p.sent_id,
      gas_id: p.gas_id,
      quantity_pending: Number(p.pending_quantity ?? 0),
      quantity_received: "",
      selected: false,
    }));

    setReceiveForm({
      receive_date: new Date().toISOString().slice(0, 10),
      condition_notes: "",
      items,
    });
    setError(null);
    setShowReceive(true);
  };

  const closeReceive = () => {
    setShowReceive(false);
    setSaving(false);
  };

  const addSendItem = () => {
    setSendForm((p) => ({ ...p, items: [...p.items, { gas_id: "", quantity_sent: "" }] }));
  };

  const removeSendItem = (idx) => {
    setSendForm((p) => ({ ...p, items: p.items.filter((_, i) => i !== idx) }));
  };

  const submitSend = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const validItems = sendForm.items
        .map((it) => ({ gas_id: it.gas_id, quantity_sent: Number(it.quantity_sent) }))
        .filter((it) => it.gas_id && Number.isFinite(it.quantity_sent) && it.quantity_sent > 0);

      if (!validItems.length) {
        throw new Error("Add at least one gas type with quantity");
      }

      for (const it of validItems) {
        await refillingAPI.sendForRefilling({
          gas_id: Number(it.gas_id),
          quantity_sent: it.quantity_sent,
          send_date: sendForm.send_date,
          expected_return_date: sendForm.expected_return_date || null,
          supplier_name: sendForm.supplier_name || null,
          notes: sendForm.notes || null,
        });
      }

      closeSend();
      await load();
      setTab("pending");
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || "Failed to send for refilling");
    } finally {
      setSaving(false);
    }
  };

  const submitReceive = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const selected = receiveForm.items
        .filter((it) => it.selected)
        .map((it) => ({
          sent_id: Number(it.sent_id),
          gas_id: Number(it.gas_id),
          quantity_received: Number(it.quantity_received),
          quantity_pending: Number(it.quantity_pending),
        }))
        .filter((it) => Number.isFinite(it.quantity_received) && it.quantity_received > 0);

      if (!selected.length) {
        throw new Error("Select at least one sent item and enter quantity received");
      }

      for (const it of selected) {
        if (it.quantity_received > it.quantity_pending) {
          throw new Error("Quantity received cannot be more than pending quantity");
        }

        await refillingAPI.receiveRefilled({
          sent_id: it.sent_id,
          gas_id: it.gas_id,
          quantity_received: it.quantity_received,
          receive_date: receiveForm.receive_date,
          condition_notes: receiveForm.condition_notes || null,
        });
      }

      closeReceive();
      await load();
      setTab("received");
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || "Failed to record received refilling");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800, color: "#0f172a" }}>Refilling Management</h1>
          <p style={{ margin: "6px 0 0", color: "#64748b", fontSize: 14 }}>
            Track cylinders sent for refilling, received back, and pending items.
          </p>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <button
            onClick={openSend}
            style={{
              background: "#0ea5e9",
              border: "none",
              borderRadius: 10,
              padding: "10px 12px",
              cursor: "pointer",
              fontWeight: 900,
              color: "white",
              display: "flex",
              alignItems: "center",
              gap: 8
            }}
          >
            <ArrowRightCircle style={{ width: 18, height: 18 }} />
            Send
          </button>
          <button
            onClick={openReceive}
            disabled={pending.length === 0}
            style={{
              background: pending.length === 0 ? "#94a3b8" : "#10b981",
              border: "none",
              borderRadius: 10,
              padding: "10px 12px",
              cursor: pending.length === 0 ? "not-allowed" : "pointer",
              fontWeight: 900,
              color: "white",
              display: "flex",
              alignItems: "center",
              gap: 8
            }}
          >
            <ArrowLeftCircle style={{ width: 18, height: 18 }} />
            Receive
          </button>
          <button
            onClick={load}
            style={{
              background: "#f1f5f9",
              border: "1px solid #e2e8f0",
              borderRadius: 10,
              padding: "10px 12px",
              cursor: "pointer",
              fontWeight: 800,
              color: "#0f172a",
              display: "flex",
              alignItems: "center",
              gap: 8
            }}
          >
            <RefreshCw style={{ width: 18, height: 18 }} />
            Refresh
          </button>
        </div>
      </div>

      <div style={{ display: "flex", gap: 10, marginBottom: 16 }}>
        <TabButton active={tab === "pending"} onClick={() => setTab("pending")}>Pending</TabButton>
        <TabButton active={tab === "sent"} onClick={() => setTab("sent")}>Sent</TabButton>
        <TabButton active={tab === "received"} onClick={() => setTab("received")}>Received</TabButton>
      </div>

      <div style={{
        background: "white",
        border: "1px solid #e2e8f0",
        borderRadius: 12,
        boxShadow: "0 1px 3px rgba(0,0,0,0.06)",
        overflow: "hidden"
      }}>
        {error && (
          <div style={{ padding: 16, color: "#b91c1c", background: "#fef2f2", borderBottom: "1px solid #fecaca" }}>{error}</div>
        )}

        {loading ? (
          <div style={{ padding: 24, color: "#64748b" }}>Loading refilling data...</div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead style={{ background: "#f8fafc" }}>
                <tr>
                  <th style={{ textAlign: "left", padding: 12, fontSize: 12, color: "#64748b", borderBottom: "1px solid #e2e8f0" }}>Gas</th>
                  <th style={{ textAlign: "right", padding: 12, fontSize: 12, color: "#64748b", borderBottom: "1px solid #e2e8f0" }}>Quantity</th>
                  <th style={{ textAlign: "left", padding: 12, fontSize: 12, color: "#64748b", borderBottom: "1px solid #e2e8f0" }}>Date</th>
                  <th style={{ textAlign: "left", padding: 12, fontSize: 12, color: "#64748b", borderBottom: "1px solid #e2e8f0" }}>Status</th>
                  <th style={{ textAlign: "right", padding: 12, fontSize: 12, color: "#64748b", borderBottom: "1px solid #e2e8f0" }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {data.map((row, idx) => {
                  const status = String(row.status || row.refilling_status || (tab === "pending" ? "pending" : tab)).toLowerCase();
                  const badgeBg = status === "received" ? "#dcfce7" : status === "sent" ? "#dbeafe" : "#fef9c3";
                  const badgeColor = status === "received" ? "#166534" : status === "sent" ? "#1d4ed8" : "#854d0e";
                  const date = row.sent_date || row.received_date || row.created_at;
                  const canDelete = tab === "sent" || tab === "received";
                  const target = tab === "sent"
                    ? { ...row, _type: "sent", sent_id: row.sent_id || row.id || row.refilling_id }
                    : { ...row, _type: "received", received_id: row.received_id || row.id || row.refilling_id };
                  return (
                    <tr key={row.id || row.refilling_id || row.sent_id || row.received_id || idx}>
                      <td style={{ padding: 12, borderBottom: "1px solid #f1f5f9", color: "#0f172a", fontWeight: 800 }}>{row.gas_name || row.gas_type || "—"}</td>
                      <td style={{ padding: 12, borderBottom: "1px solid #f1f5f9", textAlign: "right", color: "#0f172a", fontWeight: 800 }}>{Number(row.quantity || row.cylinders || row.quantity_sent || row.quantity_received || 0).toLocaleString()}</td>
                      <td style={{ padding: 12, borderBottom: "1px solid #f1f5f9", color: "#0f172a" }}>{date ? new Date(date).toLocaleDateString() : "—"}</td>
                      <td style={{ padding: 12, borderBottom: "1px solid #f1f5f9" }}>
                        <span style={{ padding: "4px 8px", borderRadius: 999, background: badgeBg, color: badgeColor, fontSize: 12, fontWeight: 900, textTransform: "capitalize" }}>
                          {status}
                        </span>
                      </td>
                      <td style={{ padding: 12, borderBottom: "1px solid #f1f5f9", textAlign: "right" }}>
                        {canDelete ? (
                          <button
                            onClick={() => openDelete(target)}
                            style={{
                              background: "#fef2f2",
                              border: "1px solid #fecaca",
                              borderRadius: 10,
                              padding: "8px 10px",
                              cursor: "pointer",
                              fontWeight: 900,
                              color: "#b91c1c",
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 8,
                            }}
                          >
                            <Trash2 style={{ width: 16, height: 16 }} />
                            Delete
                          </button>
                        ) : (
                          <span style={{ color: "#94a3b8", fontWeight: 800 }}>—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
                {data.length === 0 && (
                  <tr>
                    <td colSpan={5} style={{ padding: 20, color: "#64748b", textAlign: "center" }}>No records.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showDelete && (
        <div style={{
          position: "fixed",
          inset: 0,
          background: "rgba(15, 23, 42, 0.55)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: 16,
          zIndex: 140
        }}>
          <div style={{ width: "100%", maxWidth: 560, background: "white", borderRadius: 14, border: "1px solid #e2e8f0", boxShadow: "0 30px 60px rgba(0,0,0,0.25)", overflow: "hidden" }}>
            <div style={{ padding: 16, borderBottom: "1px solid #e2e8f0", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div style={{ fontWeight: 900, color: "#0f172a" }}>Delete Record</div>
              <button onClick={closeDelete} style={{ background: "transparent", border: "none", cursor: "pointer", color: "#64748b" }} aria-label="Close">
                <X style={{ width: 20, height: 20 }} />
              </button>
            </div>

            <div style={{ padding: 16 }}>
              <div style={{ color: "#0f172a", fontWeight: 900, marginBottom: 6 }}>
                {deleteTarget?._type === "sent" ? "Sent" : "Received"} — {deleteTarget?.gas_name || "—"}
              </div>
              <div style={{ fontSize: 13, color: "#64748b", fontWeight: 700, marginBottom: 12 }}>
                This will delete the record from the database and adjust stock automatically.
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

      {showSend && (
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
          <div style={{ width: "100%", maxWidth: 860, background: "white", borderRadius: 14, border: "1px solid #e2e8f0", boxShadow: "0 30px 60px rgba(0,0,0,0.25)", overflow: "hidden" }}>
            <div style={{ padding: 16, borderBottom: "1px solid #e2e8f0", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div style={{ fontWeight: 900, color: "#0f172a" }}>Send for Refilling</div>
              <button onClick={closeSend} style={{ background: "transparent", border: "none", cursor: "pointer", color: "#64748b" }} aria-label="Close">
                <X style={{ width: 20, height: 20 }} />
              </button>
            </div>

            <form onSubmit={submitSend} style={{ padding: 16 }}>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
                <div>
                  <label style={{ fontSize: 12, color: "#64748b", fontWeight: 900 }}>Send Date</label>
                  <input
                    type="date"
                    value={sendForm.send_date}
                    onChange={(e) => setSendForm((p) => ({ ...p, send_date: e.target.value }))}
                    required
                    style={{ width: "100%", padding: "10px 12px", border: "1px solid #cbd5e1", borderRadius: 10, outline: "none" }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: 12, color: "#64748b", fontWeight: 900 }}>Expected Return Date</label>
                  <input
                    type="date"
                    value={sendForm.expected_return_date}
                    onChange={(e) => setSendForm((p) => ({ ...p, expected_return_date: e.target.value }))}
                    style={{ width: "100%", padding: "10px 12px", border: "1px solid #cbd5e1", borderRadius: 10, outline: "none" }}
                  />
                </div>
                <div style={{ gridColumn: "1 / -1" }}>
                  <label style={{ fontSize: 12, color: "#64748b", fontWeight: 900 }}>Supplier Name</label>
                  <input
                    value={sendForm.supplier_name}
                    onChange={(e) => setSendForm((p) => ({ ...p, supplier_name: e.target.value }))}
                    placeholder="Supplier name"
                    style={{ width: "100%", padding: "10px 12px", border: "1px solid #cbd5e1", borderRadius: 10, outline: "none" }}
                  />
                </div>
              </div>

              <div style={{ marginTop: 12, border: "1px solid #e2e8f0", borderRadius: 12, overflow: "hidden" }}>
                <div style={{ padding: 12, background: "#f8fafc", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div style={{ fontWeight: 900, color: "#0f172a" }}>Gas Items</div>
                  <button
                    type="button"
                    onClick={addSendItem}
                    style={{ background: "#0ea5e9", border: "none", color: "white", borderRadius: 10, padding: "8px 10px", cursor: "pointer", fontWeight: 900, display: "inline-flex", alignItems: "center", gap: 8 }}
                  >
                    <Plus style={{ width: 16, height: 16 }} />
                    Add Item
                  </button>
                </div>
                <div style={{ padding: 12, display: "grid", gridTemplateColumns: "1fr", gap: 10 }}>
                  {sendForm.items.map((it, idx) => (
                    <div key={idx} style={{ display: "grid", gridTemplateColumns: "1fr 180px 44px", gap: 10, alignItems: "center" }}>
                      <select
                        value={it.gas_id}
                        onChange={(e) => {
                          const v = e.target.value;
                          setSendForm((p) => ({
                            ...p,
                            items: p.items.map((x, i) => (i === idx ? { ...x, gas_id: v } : x)),
                          }));
                        }}
                        required
                        style={{ width: "100%", padding: "10px 12px", border: "1px solid #cbd5e1", borderRadius: 10, outline: "none", background: "white" }}
                      >
                        <option value="" disabled>Select gas type</option>
                        {gases.map((g) => (
                          <option key={g.gas_id} value={g.gas_id}>{g.gas_name} (Stock: {g.current_stock})</option>
                        ))}
                      </select>
                      <input
                        type="number"
                        min="1"
                        step="1"
                        value={it.quantity_sent}
                        onChange={(e) => {
                          const v = e.target.value;
                          setSendForm((p) => ({
                            ...p,
                            items: p.items.map((x, i) => (i === idx ? { ...x, quantity_sent: v } : x)),
                          }));
                        }}
                        placeholder="Qty"
                        required
                        style={{ width: "100%", padding: "10px 12px", border: "1px solid #cbd5e1", borderRadius: 10, outline: "none" }}
                      />
                      <button
                        type="button"
                        onClick={() => removeSendItem(idx)}
                        disabled={sendForm.items.length === 1}
                        style={{ width: 44, height: 42, borderRadius: 10, border: "1px solid #fee2e2", background: sendForm.items.length === 1 ? "#f1f5f9" : "#fef2f2", cursor: sendForm.items.length === 1 ? "not-allowed" : "pointer", display: "inline-flex", alignItems: "center", justifyContent: "center" }}
                        aria-label="Remove"
                      >
                        <Trash2 style={{ width: 18, height: 18, color: sendForm.items.length === 1 ? "#94a3b8" : "#b91c1c" }} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div style={{ marginTop: 12 }}>
                <label style={{ fontSize: 12, color: "#64748b", fontWeight: 900 }}>Notes (optional)</label>
                <input
                  value={sendForm.notes}
                  onChange={(e) => setSendForm((p) => ({ ...p, notes: e.target.value }))}
                  style={{ width: "100%", padding: "10px 12px", border: "1px solid #cbd5e1", borderRadius: 10, outline: "none" }}
                />
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 16 }}>
                <button
                  type="button"
                  onClick={closeSend}
                  style={{ padding: "10px 14px", borderRadius: 10, border: "1px solid #e2e8f0", background: "#f8fafc", cursor: "pointer", fontWeight: 900, color: "#0f172a" }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  style={{ padding: "10px 14px", borderRadius: 10, border: "none", background: saving ? "#94a3b8" : "#0ea5e9", cursor: saving ? "not-allowed" : "pointer", fontWeight: 900, color: "white" }}
                >
                  {saving ? "Saving..." : "Send"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showReceive && (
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
          <div style={{ width: "100%", maxWidth: 920, background: "white", borderRadius: 14, border: "1px solid #e2e8f0", boxShadow: "0 30px 60px rgba(0,0,0,0.25)", overflow: "hidden" }}>
            <div style={{ padding: 16, borderBottom: "1px solid #e2e8f0", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div style={{ fontWeight: 900, color: "#0f172a" }}>Receive Refilled Cylinders</div>
              <button onClick={closeReceive} style={{ background: "transparent", border: "none", cursor: "pointer", color: "#64748b" }} aria-label="Close">
                <X style={{ width: 20, height: 20 }} />
              </button>
            </div>

            <form onSubmit={submitReceive} style={{ padding: 16 }}>
              <div style={{ display: "grid", gridTemplateColumns: "240px 1fr", gap: 12, alignItems: "end" }}>
                <div>
                  <label style={{ fontSize: 12, color: "#64748b", fontWeight: 900 }}>Receive Date</label>
                  <input
                    type="date"
                    value={receiveForm.receive_date}
                    onChange={(e) => setReceiveForm((p) => ({ ...p, receive_date: e.target.value }))}
                    required
                    style={{ width: "100%", padding: "10px 12px", border: "1px solid #cbd5e1", borderRadius: 10, outline: "none" }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: 12, color: "#64748b", fontWeight: 900 }}>Condition Notes (optional)</label>
                  <input
                    value={receiveForm.condition_notes}
                    onChange={(e) => setReceiveForm((p) => ({ ...p, condition_notes: e.target.value }))}
                    placeholder="e.g. damaged valve / dirty cylinder"
                    style={{ width: "100%", padding: "10px 12px", border: "1px solid #cbd5e1", borderRadius: 10, outline: "none" }}
                  />
                </div>
              </div>

              <div style={{ marginTop: 12, border: "1px solid #e2e8f0", borderRadius: 12, overflow: "hidden" }}>
                <div style={{ padding: 12, background: "#f8fafc", fontWeight: 900, color: "#0f172a" }}>Pending Items</div>
                <div style={{ maxHeight: 340, overflow: "auto" }}>
                  <table style={{ width: "100%", borderCollapse: "collapse" }}>
                    <thead style={{ background: "#fff" }}>
                      <tr>
                        <th style={{ textAlign: "left", padding: 10, fontSize: 12, color: "#64748b", borderBottom: "1px solid #e2e8f0" }}>Select</th>
                        <th style={{ textAlign: "left", padding: 10, fontSize: 12, color: "#64748b", borderBottom: "1px solid #e2e8f0" }}>Supplier</th>
                        <th style={{ textAlign: "left", padding: 10, fontSize: 12, color: "#64748b", borderBottom: "1px solid #e2e8f0" }}>Gas</th>
                        <th style={{ textAlign: "right", padding: 10, fontSize: 12, color: "#64748b", borderBottom: "1px solid #e2e8f0" }}>Pending</th>
                        <th style={{ textAlign: "right", padding: 10, fontSize: 12, color: "#64748b", borderBottom: "1px solid #e2e8f0" }}>Receive Qty</th>
                      </tr>
                    </thead>
                    <tbody>
                      {receiveForm.items.map((it, idx) => {
                        const row = pending.find((p) => Number(p.sent_id) === Number(it.sent_id));
                        return (
                          <tr key={it.sent_id}>
                            <td style={{ padding: 10, borderBottom: "1px solid #f1f5f9" }}>
                              <input
                                type="checkbox"
                                checked={it.selected}
                                onChange={(e) => {
                                  const checked = e.target.checked;
                                  setReceiveForm((p) => ({
                                    ...p,
                                    items: p.items.map((x, i) => (i === idx ? { ...x, selected: checked } : x)),
                                  }));
                                }}
                              />
                            </td>
                            <td style={{ padding: 10, borderBottom: "1px solid #f1f5f9", color: "#0f172a" }}>{row?.supplier_name || "—"}</td>
                            <td style={{ padding: 10, borderBottom: "1px solid #f1f5f9", color: "#0f172a", fontWeight: 800 }}>{row?.gas_name || "—"}</td>
                            <td style={{ padding: 10, borderBottom: "1px solid #f1f5f9", textAlign: "right", color: "#0f172a", fontWeight: 800 }}>{Number(it.quantity_pending || 0).toLocaleString()}</td>
                            <td style={{ padding: 10, borderBottom: "1px solid #f1f5f9", textAlign: "right" }}>
                              <input
                                type="number"
                                min="0"
                                step="1"
                                disabled={!it.selected}
                                value={it.quantity_received}
                                onChange={(e) => {
                                  const v = e.target.value;
                                  setReceiveForm((p) => ({
                                    ...p,
                                    items: p.items.map((x, i) => (i === idx ? { ...x, quantity_received: v } : x)),
                                  }));
                                }}
                                placeholder="0"
                                style={{ width: 120, padding: "8px 10px", border: "1px solid #cbd5e1", borderRadius: 10, outline: "none" }}
                              />
                            </td>
                          </tr>
                        );
                      })}
                      {receiveForm.items.length === 0 && (
                        <tr>
                          <td colSpan={5} style={{ padding: 14, color: "#64748b", textAlign: "center" }}>No pending refilling records.</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 16 }}>
                <button
                  type="button"
                  onClick={closeReceive}
                  style={{ padding: "10px 14px", borderRadius: 10, border: "1px solid #e2e8f0", background: "#f8fafc", cursor: "pointer", fontWeight: 900, color: "#0f172a" }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  style={{ padding: "10px 14px", borderRadius: 10, border: "none", background: saving ? "#94a3b8" : "#10b981", cursor: saving ? "not-allowed" : "pointer", fontWeight: 900, color: "white" }}
                >
                  {saving ? "Saving..." : "Receive"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Refilling;
