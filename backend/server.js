const express = require("express");
const cors = require("cors");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Static files for uploads
app.use("/uploads", express.static("uploads"));

// Routes
app.get("/", (req, res) => {
  res.json({ message: "Gas Refilling System API is running!" });
});

// Import routes
const authRoutes = require("./routes/auth");
const gasRoutes = require("./routes/gas");
const customerRoutes = require("./routes/customers");
const salesRoutes = require("./routes/sales");
const debtRoutes = require("./routes/debts");
const refillingRoutes = require("./routes/refilling");
const expenseRoutes = require("./routes/expenses");

app.use("/api/auth", authRoutes);
app.use("/api/gas", gasRoutes);
app.use("/api/customers", customerRoutes);
app.use("/api/sales", salesRoutes);
app.use("/api/debts", debtRoutes);
app.use("/api/refilling", refillingRoutes);
app.use("/api/expenses", expenseRoutes);

// Start server
app.listen(PORT, () => {
  console.log("Server is running on port " + PORT);
});

module.exports = app;
