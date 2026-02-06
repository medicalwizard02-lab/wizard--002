const db = require("../config/database");

const User = {
  // Find user by email
  findByEmail: async (email) => {
    const [rows] = await db.execute(
      "SELECT * FROM users WHERE email = ?",
      [email]
    );
    return rows[0];
  },

  // Find user by username
  findByUsername: async (username) => {
    const [rows] = await db.execute(
      "SELECT * FROM users WHERE username = ?",
      [username]
    );
    return rows[0];
  },

  // Create new user
  create: async (userData) => {
    const { username, password_hash, full_name, role, phone, email } = userData;
    const [result] = await db.execute(
      "INSERT INTO users (username, password_hash, full_name, role, phone, email) VALUES (?, ?, ?, ?, ?, ?)",
      [username, password_hash, full_name, role, phone, email]
    );
    return result.insertId;
  },

  // Find user by ID
  findById: async (id) => {
    const [rows] = await db.execute(
      "SELECT user_id, username, full_name, role, phone, email, created_at FROM users WHERE user_id = ?",
      [id]
    );
    return rows[0];
  }
};

module.exports = User;
