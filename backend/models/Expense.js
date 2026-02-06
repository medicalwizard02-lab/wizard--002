const db = require("../config/database");

const Expense = {
  // Get all expenses
  getAll: async () => {
    const [rows] = await db.execute(`
      SELECT * FROM expenses 
      ORDER BY expense_date DESC, created_at DESC
    `);
    return rows;
  },

  // Get expense by ID
  findById: async (id) => {
    const [rows] = await db.execute(
      "SELECT * FROM expenses WHERE expense_id = ?",
      [id]
    );
    return rows[0];
  },

  // Create new expense
  create: async (expenseData) => {
    const { expense_category, description, amount, expense_date, payment_method, recorded_by, receipt_url, notes } = expenseData;
    const [result] = await db.execute(
      "INSERT INTO expenses (expense_category, description, amount, expense_date, payment_method, recorded_by, receipt_url, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
      [expense_category, description, amount, expense_date, payment_method || 'cash', recorded_by, receipt_url || null, notes || null]
    );
    return result.insertId;
  },

  // Get expenses by date range
  getByDateRange: async (startDate, endDate) => {
    const [rows] = await db.execute(`
      SELECT * FROM expenses 
      WHERE expense_date BETWEEN ? AND ?
      ORDER BY expense_date DESC
    `, [startDate, endDate]);
    return rows;
  },

  // Get expenses by category
  getByCategory: async (category) => {
    const [rows] = await db.execute(`
      SELECT * FROM expenses 
      WHERE expense_category = ?
      ORDER BY expense_date DESC
    `, [category]);
    return rows;
  },

  // Get expense summary by date
  getDailySummary: async (date) => {
    const [rows] = await db.execute(`
      SELECT 
        COUNT(*) as total_expenses,
        SUM(amount) as total_amount,
        expense_category,
        COUNT(*) as expense_count
      FROM expenses 
      WHERE expense_date = ?
      GROUP BY expense_category
    `, [date]);
    return rows;
  },

  // Get expense summary by date range
  getDateRangeSummary: async (startDate, endDate) => {
    const [rows] = await db.execute(`
      SELECT 
        COUNT(*) as total_expenses,
        SUM(amount) as total_amount,
        expense_category,
        COUNT(*) as expense_count
      FROM expenses 
      WHERE expense_date BETWEEN ? AND ?
      GROUP BY expense_category
    `, [startDate, endDate]);
    return rows;
  },

  // Get weekly summary
  getWeeklySummary: async () => {
    const [rows] = await db.execute(`
      SELECT 
        WEEK(expense_date) as week_number,
        YEAR(expense_date) as year,
        COUNT(*) as total_expenses,
        SUM(amount) as total_amount
      FROM expenses 
      WHERE expense_date >= DATE_SUB(CURDATE(), INTERVAL 8 WEEK)
      GROUP BY WEEK(expense_date), YEAR(expense_date)
      ORDER BY year DESC, week_number DESC
    `);
    return rows;
  },

  // Get monthly summary
  getMonthlySummary: async () => {
    const [rows] = await db.execute(`
      SELECT 
        MONTH(expense_date) as month,
        YEAR(expense_date) as year,
        COUNT(*) as total_expenses,
        SUM(amount) as total_amount
      FROM expenses 
      WHERE expense_date >= DATE_SUB(CURDATE(), INTERVAL 12 MONTH)
      GROUP BY MONTH(expense_date), YEAR(expense_date)
      ORDER BY year DESC, month DESC
    `);
    return rows;
  },

  // Get expenses by payment method
  getByPaymentMethod: async (paymentMethod) => {
    const [rows] = await db.execute(`
      SELECT * FROM expenses 
      WHERE payment_method = ?
      ORDER BY expense_date DESC
    `, [paymentMethod]);
    return rows;
  },

  // Update expense
  update: async (id, expenseData) => {
    const { expense_category, description, amount, expense_date, payment_method, receipt_url, notes } = expenseData;
    const [result] = await db.execute(
      "UPDATE expenses SET expense_category = ?, description = ?, amount = ?, expense_date = ?, payment_method = ?, receipt_url = ?, notes = ? WHERE expense_id = ?",
      [expense_category, description, amount, expense_date, payment_method, receipt_url, notes, id]
    );
    return result.affectedRows;
  },

  // Delete expense
  delete: async (id) => {
    const [result] = await db.execute("DELETE FROM expenses WHERE expense_id = ?", [id]);
    return result.affectedRows;
  },

  // Get total expenses for period
  getTotalExpenses: async (startDate, endDate) => {
    const [rows] = await db.execute(`
      SELECT SUM(amount) as total_amount
      FROM expenses 
      WHERE expense_date BETWEEN ? AND ?
    `, [startDate, endDate]);
    return rows[0].total_amount || 0;
  },

  // Get expense categories
  getCategories: async () => {
    const [rows] = await db.execute(`
      SELECT DISTINCT expense_category
      FROM expenses 
      ORDER BY expense_category
    `);
    return rows.map(row => row.expense_category);
  }
};

module.exports = Expense;
