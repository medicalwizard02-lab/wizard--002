const db = require("../config/database");

const DebtPayment = {
  // Get all debt payments with debt and customer details
  getAll: async () => {
    const [rows] = await db.execute(`
      SELECT dp.*, d.customer_id, c.customer_name 
      FROM debt_payments dp 
      LEFT JOIN debts d ON dp.debt_id = d.debt_id 
      LEFT JOIN customers c ON d.customer_id = c.customer_id 
      ORDER BY dp.payment_date DESC, dp.created_at DESC
    `);
    return rows;
  },

  // Get debt payment by ID
  findById: async (id) => {
    const [rows] = await db.execute(`
      SELECT dp.*, d.customer_id, c.customer_name 
      FROM debt_payments dp 
      LEFT JOIN debts d ON dp.debt_id = d.debt_id 
      LEFT JOIN customers c ON d.customer_id = c.customer_id 
      WHERE dp.payment_id = ?
    `, [id]);
    return rows[0];
  },

  // Create new debt payment
  create: async (paymentData) => {
    const { debt_id, amount_paid, payment_date, payment_method, received_by, notes } = paymentData;
    const [result] = await db.execute(
      "INSERT INTO debt_payments (debt_id, amount_paid, payment_date, payment_method, received_by, notes) VALUES (?, ?, ?, ?, ?, ?)",
      [debt_id, amount_paid, payment_date, payment_method || 'cash', received_by, notes || null]
    );
    return result.insertId;
  },

  // Get payments by debt ID
  getByDebtId: async (debtId) => {
    const [rows] = await db.execute(`
      SELECT dp.*, d.customer_id, c.customer_name 
      FROM debt_payments dp 
      LEFT JOIN debts d ON dp.debt_id = d.debt_id 
      LEFT JOIN customers c ON d.customer_id = c.customer_id 
      WHERE dp.debt_id = ?
      ORDER BY dp.payment_date DESC
    `, [debtId]);
    return rows;
  },

  // Get payments by customer
  getByCustomer: async (customerId) => {
    const [rows] = await db.execute(`
      SELECT dp.*, d.customer_id, c.customer_name 
      FROM debt_payments dp 
      LEFT JOIN debts d ON dp.debt_id = d.debt_id 
      LEFT JOIN customers c ON d.customer_id = c.customer_id 
      WHERE d.customer_id = ?
      ORDER BY dp.payment_date DESC
    `, [customerId]);
    return rows;
  },

  // Get payments by date range
  getByDateRange: async (startDate, endDate) => {
    const [rows] = await db.execute(`
      SELECT dp.*, d.customer_id, c.customer_name 
      FROM debt_payments dp 
      LEFT JOIN debts d ON dp.debt_id = d.debt_id 
      LEFT JOIN customers c ON d.customer_id = c.customer_id 
      WHERE dp.payment_date BETWEEN ? AND ?
      ORDER BY dp.payment_date DESC
    `, [startDate, endDate]);
    return rows;
  },

  // Get payment summary by date
  getPaymentSummary: async (date) => {
    const [rows] = await db.execute(`
      SELECT 
        COUNT(*) as total_payments,
        SUM(amount_paid) as total_collected,
        payment_method,
        COUNT(*) as payment_count
      FROM debt_payments 
      WHERE payment_date = ?
      GROUP BY payment_method
    `, [date]);
    return rows;
  },

  // Delete debt payment
  delete: async (id) => {
    const [result] = await db.execute("DELETE FROM debt_payments WHERE payment_id = ?", [id]);
    return result.affectedRows;
  },

  deleteByDebtId: async (debtId) => {
    const [result] = await db.execute(
      "DELETE FROM debt_payments WHERE debt_id = ?",
      [debtId]
    );
    return result.affectedRows;
  }
};

module.exports = DebtPayment;
