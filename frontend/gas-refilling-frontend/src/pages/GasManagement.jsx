import React, { useState, useEffect } from "react";
import { gasAPI } from "../services/api";
import { Package, Plus, Edit, Trash2, AlertCircle, Image as ImageIcon, X } from "lucide-react";

const GasManagement = () => {
  const [gases, setGases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingGas, setEditingGas] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [form, setForm] = useState({
    gas_name: "",
    price_per_kg: "",
    weight_kg: "",
    current_stock: "0",
    reorder_level: "5",
    description: "",
  });
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);

  const BACKEND_ORIGIN = "http://localhost:5000";

  useEffect(() => {
    loadGases();
  }, []);

  const loadGases = async () => {
    try {
      setError(null);
      const response = await gasAPI.getAll();
      setGases(response.data);
    } catch (error) {
      setError(error?.response?.data?.message || error?.message || "Failed to load gas types");
    } finally {
      setLoading(false);
    }
  };

  const openAdd = () => {
    setEditingGas(null);
    setForm({
      gas_name: "",
      price_per_kg: "",
      weight_kg: "",
      current_stock: "0",
      reorder_level: "5",
      description: "",
    });
    setImageFile(null);
    setImagePreview(null);
    setError(null);
    setShowAddForm(true);
  };

  const openEdit = (gas) => {
    setEditingGas(gas);
    setForm({
      gas_name: gas.gas_name ?? "",
      price_per_kg: gas.price_per_kg ?? "",
      weight_kg: gas.weight_kg ?? "",
      current_stock: gas.current_stock ?? 0,
      reorder_level: gas.reorder_level ?? 5,
      description: gas.description ?? "",
    });
    setImageFile(null);
    setImagePreview(gas.image_url ? `${BACKEND_ORIGIN}${gas.image_url}` : null);
    setError(null);
    setShowAddForm(true);
  };

  const closeModal = () => {
    setShowAddForm(false);
    setEditingGas(null);
    setImageFile(null);
    setImagePreview(null);
    setSaving(false);
  };

  const onPickImage = (file) => {
    setImageFile(file || null);
    if (!file) {
      if (editingGas?.image_url) {
        setImagePreview(`${BACKEND_ORIGIN}${editingGas.image_url}`);
      } else {
        setImagePreview(null);
      }
      return;
    }
    const url = URL.createObjectURL(file);
    setImagePreview(url);
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError(null);

    try {
      const fd = new FormData();
      fd.append("gas_name", form.gas_name);
      fd.append("price_per_kg", String(form.price_per_kg));
      fd.append("weight_kg", String(form.weight_kg));
      fd.append("current_stock", String(form.current_stock));
      fd.append("reorder_level", String(form.reorder_level));
      fd.append("description", form.description || "");
      if (editingGas?.image_url && !imageFile) {
        fd.append("image_url", editingGas.image_url);
      }
      if (imageFile) {
        fd.append("image", imageFile);
      }

      if (editingGas?.gas_id) {
        await gasAPI.update(editingGas.gas_id, fd);
      } else {
        await gasAPI.create(fd);
      }

      await loadGases();
      closeModal();
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const onDelete = async (gas) => {
    const ok = window.confirm(`Delete gas type "${gas.gas_name}"? This will remove it from active list.`);
    if (!ok) return;
    try {
      setError(null);
      await gasAPI.delete(gas.gas_id);
      await loadGases();
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || "Delete failed");
    }
  };

  return (
    <div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "24px" }}>
          <h1 style={{ fontSize: "24px", fontWeight: "bold", color: "#1f2937" }}>
            Gas Management
          </h1>
          <button
            onClick={openAdd}
            style={{
              backgroundColor: "#3b82f6",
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
            Add Gas Type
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
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: "20px" }}>
            {gases.map((gas) => (
              <div key={gas.gas_id} style={{
                backgroundColor: "white",
                padding: "20px",
                borderRadius: "12px",
                boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
                border: "1px solid #e5e7eb"
              }}>
                <div style={{ display: "flex", alignItems: "center", marginBottom: "12px" }}>
                  {gas.image_url ? (
                    <div style={{
                      width: "44px",
                      height: "44px",
                      borderRadius: "10px",
                      overflow: "hidden",
                      marginRight: "12px",
                      border: "1px solid #e5e7eb",
                      backgroundColor: "#f8fafc",
                      flexShrink: 0
                    }}>
                      <img
                        src={`${BACKEND_ORIGIN}${gas.image_url}`}
                        alt={gas.gas_name}
                        style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                      />
                    </div>
                  ) : (
                    <div style={{
                      width: "44px",
                      height: "44px",
                      backgroundColor: "#dbeafe",
                      borderRadius: "10px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      marginRight: "12px",
                      flexShrink: 0
                    }}>
                      <Package style={{ width: "22px", height: "22px", color: "#3b82f6" }} />
                    </div>
                  )}
                  <div>
                    <h3 style={{ fontSize: "16px", fontWeight: "bold", color: "#1f2937", margin: 0 }}>
                      {gas.gas_name}
                    </h3>
                    <p style={{ fontSize: "14px", color: "#6b7280", margin: 0 }}>
                      KES {gas.price_per_kg}/kg
                    </p>
                    <p style={{ fontSize: "12px", color: "#94a3b8", margin: 0 }}>
                      Weight: {gas.weight_kg} kg
                    </p>
                  </div>
                </div>
                
                <div style={{ marginBottom: "12px" }}>
                  <p style={{ fontSize: "12px", color: "#6b7280", margin: "0 0 4px 0" }}>
                    Stock: {gas.current_stock} cylinders
                  </p>
                  <div style={{
                    width: "100%",
                    height: "8px",
                    backgroundColor: "#e5e7eb",
                    borderRadius: "4px",
                    overflow: "hidden"
                  }}>
                    <div style={{
                      width: `${Math.min((gas.current_stock / 20) * 100, 100)}%`,
                      height: "100%",
                      backgroundColor: gas.current_stock < (gas.reorder_level ?? 5) ? "#ef4444" : "#10b981"
                    }}></div>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", marginTop: "8px" }}>
                    <span style={{ fontSize: "12px", color: "#64748b" }}>
                      Reorder at: {gas.reorder_level ?? 5}
                    </span>
                    <span style={{
                      fontSize: "12px",
                      fontWeight: "700",
                      color: gas.current_stock < (gas.reorder_level ?? 5) ? "#dc2626" : "#16a34a"
                    }}>
                      {gas.current_stock < (gas.reorder_level ?? 5) ? "Low stock" : "OK"}
                    </span>
                  </div>
                </div>

                <div style={{ display: "flex", gap: "8px" }}>
                  <button
                    onClick={() => openEdit(gas)}
                    style={{
                    flex: 1,
                    padding: "8px",
                    backgroundColor: "#f3f4f6",
                    border: "1px solid #d1d5db",
                    borderRadius: "6px",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "4px"
                  }}>
                    <Edit style={{ width: "16px", height: "16px", color: "#6b7280" }} />
                    Edit
                  </button>
                  <button
                    onClick={() => onDelete(gas)}
                    style={{
                    flex: 1,
                    padding: "8px",
                    backgroundColor: "#fef2f2",
                    border: "1px solid #fecaca",
                    borderRadius: "6px",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "4px"
                  }}>
                    <Trash2 style={{ width: "16px", height: "16px", color: "#dc2626" }} />
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {showAddForm && (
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
              maxWidth: "760px",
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
                <div style={{ fontWeight: "800", color: "#0f172a" }}>
                  {editingGas ? "Edit Gas Type" : "Add Gas Type"}
                </div>
                <button
                  type="button"
                  onClick={closeModal}
                  style={{ background: "transparent", border: "none", cursor: "pointer", color: "#64748b" }}
                  aria-label="Close"
                >
                  <X style={{ width: "20px", height: "20px" }} />
                </button>
              </div>

              <form onSubmit={onSubmit} style={{ padding: "16px" }}>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "16px" }}>
                  <div>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "12px" }}>
                      <div style={{ gridColumn: "1 / -1" }}>
                        <label style={{ display: "block", fontSize: "12px", color: "#64748b", fontWeight: "800", marginBottom: "6px" }}>
                          Gas Name
                        </label>
                        <input
                          value={form.gas_name}
                          onChange={(e) => setForm((p) => ({ ...p, gas_name: e.target.value }))}
                          required
                          style={{ width: "100%", padding: "10px 12px", borderRadius: "10px", border: "1px solid #cbd5e1", outline: "none" }}
                        />
                      </div>

                      <div>
                        <label style={{ display: "block", fontSize: "12px", color: "#64748b", fontWeight: "800", marginBottom: "6px" }}>
                          Price per Kg (KES)
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={form.price_per_kg}
                          onChange={(e) => setForm((p) => ({ ...p, price_per_kg: e.target.value }))}
                          required
                          style={{ width: "100%", padding: "10px 12px", borderRadius: "10px", border: "1px solid #cbd5e1", outline: "none" }}
                        />
                      </div>

                      <div>
                        <label style={{ display: "block", fontSize: "12px", color: "#64748b", fontWeight: "800", marginBottom: "6px" }}>
                          Weight (Kg)
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={form.weight_kg}
                          onChange={(e) => setForm((p) => ({ ...p, weight_kg: e.target.value }))}
                          required
                          style={{ width: "100%", padding: "10px 12px", borderRadius: "10px", border: "1px solid #cbd5e1", outline: "none" }}
                        />
                      </div>

                      <div>
                        <label style={{ display: "block", fontSize: "12px", color: "#64748b", fontWeight: "800", marginBottom: "6px" }}>
                          Current Stock
                        </label>
                        <input
                          type="number"
                          step="1"
                          min="0"
                          value={form.current_stock}
                          onChange={(e) => setForm((p) => ({ ...p, current_stock: e.target.value }))}
                          required
                          style={{ width: "100%", padding: "10px 12px", borderRadius: "10px", border: "1px solid #cbd5e1", outline: "none" }}
                        />
                      </div>

                      <div>
                        <label style={{ display: "block", fontSize: "12px", color: "#64748b", fontWeight: "800", marginBottom: "6px" }}>
                          Reorder Level
                        </label>
                        <input
                          type="number"
                          step="1"
                          min="0"
                          value={form.reorder_level}
                          onChange={(e) => setForm((p) => ({ ...p, reorder_level: e.target.value }))}
                          required
                          style={{ width: "100%", padding: "10px 12px", borderRadius: "10px", border: "1px solid #cbd5e1", outline: "none" }}
                        />
                      </div>

                      <div style={{ gridColumn: "1 / -1" }}>
                        <label style={{ display: "block", fontSize: "12px", color: "#64748b", fontWeight: "800", marginBottom: "6px" }}>
                          Description
                        </label>
                        <textarea
                          value={form.description}
                          onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                          rows={4}
                          style={{ width: "100%", padding: "10px 12px", borderRadius: "10px", border: "1px solid #cbd5e1", outline: "none", resize: "vertical" }}
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label style={{ display: "block", fontSize: "12px", color: "#64748b", fontWeight: "800", marginBottom: "6px" }}>
                      Image
                    </label>
                    <div style={{
                      border: "1px dashed #cbd5e1",
                      borderRadius: "12px",
                      padding: "12px",
                      background: "#f8fafc"
                    }}>
                      <div style={{
                        width: "100%",
                        aspectRatio: "16 / 10",
                        borderRadius: "12px",
                        background: "white",
                        border: "1px solid #e2e8f0",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        overflow: "hidden",
                        marginBottom: "10px"
                      }}>
                        {imagePreview ? (
                          <img src={imagePreview} alt="Preview" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                        ) : (
                          <div style={{ textAlign: "center", color: "#64748b" }}>
                            <ImageIcon style={{ width: "22px", height: "22px", margin: "0 auto 8px" }} />
                            <div style={{ fontSize: "12px", fontWeight: "700" }}>No image selected</div>
                          </div>
                        )}
                      </div>

                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => onPickImage(e.target.files?.[0])}
                      />
                      <div style={{ marginTop: "8px", fontSize: "12px", color: "#64748b" }}>
                        Max 5MB. Supported: jpg, png, webp.
                      </div>
                    </div>
                  </div>
                </div>

                <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "16px" }}>
                  <button
                    type="button"
                    onClick={closeModal}
                    style={{
                      padding: "10px 14px",
                      borderRadius: "10px",
                      border: "1px solid #e2e8f0",
                      background: "#f8fafc",
                      cursor: "pointer",
                      fontWeight: "800",
                      color: "#0f172a"
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    style={{
                      padding: "10px 14px",
                      borderRadius: "10px",
                      border: "none",
                      background: saving ? "#94a3b8" : "#3b82f6",
                      cursor: saving ? "not-allowed" : "pointer",
                      fontWeight: "900",
                      color: "white"
                    }}
                  >
                    {saving ? "Saving..." : (editingGas ? "Save Changes" : "Create Gas Type")}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
    </div>
  );
};

export default GasManagement;
