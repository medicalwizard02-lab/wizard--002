const db = require("../config/database");

const GasType = {
  // Get all gas types
  getAll: async () => {
    const [rows] = await db.execute(
      "SELECT * FROM gas_types WHERE is_active = 1 ORDER BY gas_name"
    );
    return rows;
  },

  // Get gas type by ID
  findById: async (id) => {
    const [rows] = await db.execute(
      "SELECT * FROM gas_types WHERE gas_id = ? AND is_active = 1",
      [id]
    );
    return rows[0];
  },

  // Create new gas type
  create: async (gasData) => {
    const { gas_name, price_per_kg, weight_kg, current_stock, reorder_level, description, image_url } = gasData;
    const [result] = await db.execute(
      "INSERT INTO gas_types (gas_name, price_per_kg, weight_kg, current_stock, reorder_level, description, image_url) VALUES (?, ?, ?, ?, ?, ?, ?)",
      [gas_name, price_per_kg, weight_kg, current_stock || 0, reorder_level ?? 5, description || null, image_url || null]
    );
    return result.insertId;
  },

  // Update gas type
  update: async (id, gasData) => {
    const { gas_name, price_per_kg, weight_kg, current_stock, reorder_level, description, image_url } = gasData;
    const [result] = await db.execute(
      "UPDATE gas_types SET gas_name = ?, price_per_kg = ?, weight_kg = ?, current_stock = ?, reorder_level = ?, description = ?, image_url = ? WHERE gas_id = ?",
      [gas_name, price_per_kg, weight_kg, current_stock, reorder_level ?? 5, description, image_url, id]
    );
    return result.affectedRows;
  },

  // Delete gas type (soft delete)
  delete: async (id) => {
    const [result] = await db.execute(
      "UPDATE gas_types SET is_active = 0 WHERE gas_id = ?",
      [id]
    );
    return result.affectedRows;
  },

  // Update stock
  updateStock: async (id, quantity) => {
    const [result] = await db.execute(
      "UPDATE gas_types SET current_stock = current_stock + ? WHERE gas_id = ?",
      [quantity, id]
    );
    return result.affectedRows;
  }
};

module.exports = GasType;
