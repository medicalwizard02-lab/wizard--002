const db = require("../config/database");

const Sale = {
  // Get all sales with customer and gas details
  getAll: async () => {
    const [rows] = await db.execute(`
      SELECT s.*, g.gas_name, c.customer_name 
      FROM sales s 
      LEFT JOIN gas_types g ON s.gas_id = g.gas_id 
      LEFT JOIN customers c ON s.customer_id = c.customer_id 
      ORDER BY s.sale_date DESC, s.sale_time DESC
    `);
    return rows;
  },

  // Get sale by ID with details
  findById: async (id) => {
    const [rows] = await db.execute(`
      SELECT s.*, g.gas_name, c.customer_name 
      FROM sales s 
      LEFT JOIN gas_types g ON s.gas_id = g.gas_id 
      LEFT JOIN customers c ON s.customer_id = c.customer_id 
      WHERE s.sale_id = ?
    `, [id]);
    return rows[0];
  },

  // Create new sale
  create: async (saleData) => {
    const { customer_id, gas_id, quantity, unit_price, total_amount, payment_status, amount_paid, sale_date, notes, recorded_by } = saleData;
    const finalSaleDate = sale_date || new Date().toISOString().split("T")[0];
    const [result] = await db.execute(
      "INSERT INTO sales (customer_id, gas_id, quantity, unit_price, total_amount, payment_status, amount_paid, sale_date, notes, recorded_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
      [customer_id || null, gas_id, quantity, unit_price, total_amount, payment_status || "paid", amount_paid || 0, finalSaleDate, notes || null, recorded_by]
    );
    return result.insertId;
  },

  // Update payment status and amount paid
  updatePayment: async (id, paymentStatus, amountPaid) => {
    const [result] = await db.execute(
      "UPDATE sales SET payment_status = ?, amount_paid = ? WHERE sale_id = ?",
      [paymentStatus, amountPaid, id]
    );
    return result.affectedRows;
  },

  // Get sales by date range
  getByDateRange: async (startDate, endDate) => {
    const [rows] = await db.execute(`
      SELECT s.*, g.gas_name, c.customer_name 
      FROM sales s 
      LEFT JOIN gas_types g ON s.gas_id = g.gas_id 
      LEFT JOIN customers c ON s.customer_id = c.customer_id 
      WHERE s.sale_date BETWEEN ? AND ?
      ORDER BY s.sale_date DESC, s.sale_time DESC
    `, [startDate, endDate]);
    return rows;
  },

  // Get daily sales summary
  getDailySummary: async (date) => {
    const [rows] = await db.execute(`
      SELECT 
        COUNT(*) as total_sales,
        SUM(quantity) as total_quantity,
        SUM(total_amount) as total_revenue,
        payment_status,
        COUNT(*) as sales_count
      FROM sales 
      WHERE sale_date = ?
      GROUP BY payment_status
    `, [date]);
    return rows;
  },

  // Get sales by customer
  getByCustomer: async (customerId) => {
    const [rows] = await db.execute(`
      SELECT s.*, g.gas_name 
      FROM sales s 
      LEFT JOIN gas_types g ON s.gas_id = g.gas_id 
      WHERE s.customer_id = ?
      ORDER BY s.sale_date DESC, s.sale_time DESC
    `, [customerId]);
    return rows;
  },

  // Delete sale
  delete: async (id) => {
    const [result] = await db.execute(
      "DELETE FROM sales WHERE sale_id = ?",
      [id]
    );
    return result.affectedRows;
  }
};

module.exports = Sale;
