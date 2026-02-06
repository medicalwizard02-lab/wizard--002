const db = require("../config/database");

const Debt = {
  // Get all debts with customer details
  getAll: async () => {
    const [rows] = await db.execute(`
      SELECT d.*, c.customer_name, c.phone 
      FROM debts d 
      LEFT JOIN customers c ON d.customer_id = c.customer_id 
      ORDER BY d.debt_date DESC, d.created_at DESC
    `);
    return rows;
  },

  // Get debt by ID with customer details
  findById: async (id) => {
    const [rows] = await db.execute(`
      SELECT d.*, c.customer_name, c.phone 
      FROM debts d 
      LEFT JOIN customers c ON d.customer_id = c.customer_id 
      WHERE d.debt_id = ?
    `, [id]);
    return rows[0];
  },

  // Get debt by sale ID
  findBySaleId: async (saleId) => {
    const [rows] = await db.execute(
      "SELECT * FROM debts WHERE sale_id = ? LIMIT 1",
      [saleId]
    );
    return rows[0];
  },

  // Create new debt
  create: async (debtData) => {
    const { customer_id, sale_id, total_debt_amount, amount_paid, remaining_balance, status, debt_date, due_date, notes } = debtData;
    const [result] = await db.execute(
      "INSERT INTO debts (customer_id, sale_id, total_debt_amount, amount_paid, remaining_balance, status, debt_date, due_date, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
      [customer_id, sale_id || null, total_debt_amount, amount_paid || 0, remaining_balance, status || 'pending', debt_date, due_date || null, notes || null]
    );
    return result.insertId;
  },

  // Get debts by customer
  getByCustomer: async (customerId) => {
    const [rows] = await db.execute(`
      SELECT d.*, c.customer_name 
      FROM debts d 
      LEFT JOIN customers c ON d.customer_id = c.customer_id 
      WHERE d.customer_id = ?
      ORDER BY d.debt_date DESC
    `, [customerId]);
    return rows;
  },

  // Get debts by status
  getByStatus: async (status) => {
    const [rows] = await db.execute(`
      SELECT d.*, c.customer_name, c.phone 
      FROM debts d 
      LEFT JOIN customers c ON d.customer_id = c.customer_id 
      WHERE d.status = ?
      ORDER BY d.debt_date DESC
    `, [status]);
    return rows;
  },

  // Update debt status and balance
  updateStatus: async (id, amountPaid, newStatus) => {
    const [result] = await db.execute(
      "UPDATE debts SET amount_paid = amount_paid + ?, remaining_balance = remaining_balance - ?, status = ?, updated_at = CURRENT_TIMESTAMP WHERE debt_id = ?",
      [amountPaid, amountPaid, newStatus, id]
    );
    return result.affectedRows;
  },

  // Update debt
  update: async (id, debtData) => {
    const { total_debt_amount, amount_paid, remaining_balance, status, due_date, notes } = debtData;
    const [result] = await db.execute(
      "UPDATE debts SET total_debt_amount = ?, amount_paid = ?, remaining_balance = ?, status = ?, due_date = ?, notes = ?, updated_at = CURRENT_TIMESTAMP WHERE debt_id = ?",
      [total_debt_amount, amount_paid, remaining_balance, status, due_date, notes, id]
    );
    return result.affectedRows;
  },

  // Delete debt
  delete: async (id) => {
    const [result] = await db.execute("DELETE FROM debts WHERE debt_id = ?", [id]);
    return result.affectedRows;
  },

  // Get debt summary
  getDebtSummary: async () => {
    const [rows] = await db.execute(`
      SELECT 
        COUNT(*) as total_debts,
        SUM(total_debt_amount) as total_debt_amount,
        SUM(amount_paid) as total_paid,
        SUM(remaining_balance) as total_outstanding,
        SUM(CASE WHEN status = 'pending' THEN remaining_balance ELSE 0 END) as pending_amount,
        SUM(CASE WHEN status = 'partially_paid' THEN remaining_balance ELSE 0 END) as partially_paid_amount,
        SUM(CASE WHEN status = 'fully_paid' THEN remaining_balance ELSE 0 END) as fully_paid_amount
      FROM debts
    `);
    return rows[0];
  },

  // Get overdue debts
  getOverdueDebts: async () => {
    const [rows] = await db.execute(`
      SELECT d.*, c.customer_name, c.phone 
      FROM debts d 
      LEFT JOIN customers c ON d.customer_id = c.customer_id 
      WHERE d.due_date < CURDATE() AND d.status != 'fully_paid'
      ORDER BY d.due_date ASC
    `);
    return rows;
  }
};

module.exports = Debt;
