const db = require("../config/database");

const Customer = {
  // Get all customers
  getAll: async () => {
    const [rows] = await db.execute(
      "SELECT * FROM customers WHERE is_active = 1 ORDER BY customer_name"
    );
    return rows;
  },

  // Get customer by ID
  findById: async (id) => {
    const [rows] = await db.execute(
      "SELECT * FROM customers WHERE customer_id = ? AND is_active = 1",
      [id]
    );
    return rows[0];
  },

  // Create new customer
  create: async (customerData) => {
    const { customer_name, phone, email, address } = customerData;
    const [result] = await db.execute(
      "INSERT INTO customers (customer_name, phone, email, address) VALUES (?, ?, ?, ?)",
      [customer_name, phone || null, email || null, address || null]
    );
    return result.insertId;
  },

  // Update customer
  update: async (id, customerData) => {
    const { customer_name, phone, email, address } = customerData;
    const [result] = await db.execute(
      "UPDATE customers SET customer_name = ?, phone = ?, email = ?, address = ? WHERE customer_id = ?",
      [customer_name, phone, email, address, id]
    );
    return result.affectedRows;
  },

  // Delete customer (soft delete)
  delete: async (id) => {
    const [result] = await db.execute(
      "UPDATE customers SET is_active = 0 WHERE customer_id = ?",
      [id]
    );
    return result.affectedRows;
  },

  // Update customer's total debt
  updateTotalDebt: async (customerId, amount) => {
    const [result] = await db.execute(
      "UPDATE customers SET total_debt = total_debt + ? WHERE customer_id = ?",
      [amount, customerId]
    );
    return result.affectedRows;
  },

  // Set customer's total debt (absolute)
  setTotalDebt: async (customerId, totalDebt) => {
    const [result] = await db.execute(
      "UPDATE customers SET total_debt = ? WHERE customer_id = ?",
      [totalDebt, customerId]
    );
    return result.affectedRows;
  }
};

module.exports = Customer;
