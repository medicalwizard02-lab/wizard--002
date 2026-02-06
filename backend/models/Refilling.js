const db = require("../config/database");

const Refilling = {
  // Get all sent refilling with gas details
  getAllSent: async () => {
    const [rows] = await db.execute(`
      SELECT rs.*, g.gas_name 
      FROM refilling_sent rs 
      LEFT JOIN gas_types g ON rs.gas_id = g.gas_id 
      ORDER BY rs.send_date DESC, rs.created_at DESC
    `);
    return rows;
  },

  // Get all received refilling with gas details
  getAllReceived: async () => {
    const [rows] = await db.execute(`
      SELECT rr.*, rs.supplier_name, g.gas_name 
      FROM refilling_received rr 
      LEFT JOIN refilling_sent rs ON rr.sent_id = rs.sent_id 
      LEFT JOIN gas_types g ON rr.gas_id = g.gas_id 
      ORDER BY rr.receive_date DESC, rr.created_at DESC
    `);
    return rows;
  },

  // Get sent refilling by ID
  getSentById: async (id) => {
    const [rows] = await db.execute(`
      SELECT rs.*, g.gas_name 
      FROM refilling_sent rs 
      LEFT JOIN gas_types g ON rs.gas_id = g.gas_id 
      WHERE rs.sent_id = ?
    `, [id]);
    return rows[0];
  },

  // Get received refilling by ID
  getReceivedById: async (id) => {
    const [rows] = await db.execute(`
      SELECT rr.*, rs.supplier_name, g.gas_name 
      FROM refilling_received rr 
      LEFT JOIN refilling_sent rs ON rr.sent_id = rs.sent_id 
      LEFT JOIN gas_types g ON rr.gas_id = g.gas_id 
      WHERE rr.received_id = ?
    `, [id]);
    return rows[0];
  },

  // Create new sent refilling
  createSent: async (refillingData) => {
    const { gas_id, quantity_sent, send_date, expected_return_date, supplier_name, cost_per_unit, total_cost, sent_by, notes } = refillingData;
    const [result] = await db.execute(
      "INSERT INTO refilling_sent (gas_id, quantity_sent, send_date, expected_return_date, supplier_name, cost_per_unit, total_cost, sent_by, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
      [gas_id, quantity_sent, send_date, expected_return_date || null, supplier_name || null, cost_per_unit || null, total_cost || null, sent_by, notes || null]
    );
    return result.insertId;
  },

  // Create new received refilling
  createReceived: async (refillingData) => {
    const { sent_id, gas_id, quantity_received, receive_date, received_by, condition_notes } = refillingData;
    const [result] = await db.execute(
      "INSERT INTO refilling_received (sent_id, gas_id, quantity_received, receive_date, received_by, condition_notes) VALUES (?, ?, ?, ?, ?, ?)",
      [sent_id, gas_id, quantity_received, receive_date, received_by, condition_notes || null]
    );
    return result.insertId;
  },

  // Get sent refilling by status
  getSentByStatus: async (status) => {
    const [rows] = await db.execute(`
      SELECT rs.*, g.gas_name 
      FROM refilling_sent rs 
      LEFT JOIN gas_types g ON rs.gas_id = g.gas_id 
      WHERE rs.status = ?
      ORDER BY rs.send_date DESC
    `, [status]);
    return rows;
  },

  // Get received by sent ID
  getReceivedBySentId: async (sentId) => {
    const [rows] = await db.execute(`
      SELECT rr.*, rs.supplier_name, g.gas_name 
      FROM refilling_received rr 
      LEFT JOIN refilling_sent rs ON rr.sent_id = rs.sent_id 
      LEFT JOIN gas_types g ON rr.gas_id = g.gas_id 
      WHERE rr.sent_id = ?
      ORDER BY rr.receive_date DESC
    `, [sentId]);
    return rows;
  },

  // Update sent refilling status
  updateSentStatus: async (id, status) => {
    const [result] = await db.execute(
      "UPDATE refilling_sent SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE sent_id = ?",
      [status, id]
    );
    return result.affectedRows;
  },

  // Get refilling summary
  getRefillingSummary: async () => {
    const [rows] = await db.execute(`
      SELECT 
        COUNT(*) as total_sent,
        SUM(quantity_sent) as total_quantity_sent,
        SUM(total_cost) as total_cost,
        SUM(CASE WHEN status = 'sent' THEN quantity_sent ELSE 0 END) as pending_quantity,
        SUM(CASE WHEN status = 'partially_received' THEN quantity_sent ELSE 0 END) as partially_received_quantity,
        SUM(CASE WHEN status = 'fully_received' THEN quantity_sent ELSE 0 END) as fully_received_quantity
      FROM refilling_sent
    `);
    return rows[0];
  },

  // Get pending refilling (sent but not fully received)
  getPendingRefilling: async () => {
    const [rows] = await db.execute(`
      SELECT rs.*, g.gas_name, 
        (SELECT COALESCE(SUM(quantity_received), 0) FROM refilling_received WHERE sent_id = rs.sent_id) as total_received,
        (rs.quantity_sent - COALESCE(SUM(quantity_received), 0)) as pending_quantity
      FROM refilling_sent rs 
      LEFT JOIN gas_types g ON rs.gas_id = g.gas_id 
      LEFT JOIN refilling_received rr ON rs.sent_id = rr.sent_id 
      WHERE rs.status != 'fully_received'
      GROUP BY rs.sent_id
      ORDER BY rs.send_date DESC
    `);
    return rows;
  },

  // Get refilling by date range
  getSentByDateRange: async (startDate, endDate) => {
    const [rows] = await db.execute(`
      SELECT rs.*, g.gas_name 
      FROM refilling_sent rs 
      LEFT JOIN gas_types g ON rs.gas_id = g.gas_id 
      WHERE rs.send_date BETWEEN ? AND ?
      ORDER BY rs.send_date DESC
    `, [startDate, endDate]);
    return rows;
  },

  // Get received by date range
  getReceivedByDateRange: async (startDate, endDate) => {
    const [rows] = await db.execute(`
      SELECT rr.*, rs.supplier_name, g.gas_name 
      FROM refilling_received rr 
      LEFT JOIN refilling_sent rs ON rr.sent_id = rs.sent_id 
      LEFT JOIN gas_types g ON rr.gas_id = g.gas_id 
      WHERE rr.receive_date BETWEEN ? AND ?
      ORDER BY rr.receive_date DESC
    `, [startDate, endDate]);
    return rows;
  },

  deleteReceived: async (receivedId) => {
    const [result] = await db.execute(
      "DELETE FROM refilling_received WHERE received_id = ?",
      [receivedId]
    );
    return result.affectedRows;
  },

  deleteReceivedBySentId: async (sentId) => {
    const [result] = await db.execute(
      "DELETE FROM refilling_received WHERE sent_id = ?",
      [sentId]
    );
    return result.affectedRows;
  },

  deleteSent: async (sentId) => {
    const [result] = await db.execute(
      "DELETE FROM refilling_sent WHERE sent_id = ?",
      [sentId]
    );
    return result.affectedRows;
  }
};

module.exports = Refilling;
