const express = require("express");
const router = express.Router();
const expenseController = require("../controllers/expenseController");
const authMiddleware = require("../middleware/auth");

// All expense routes require authentication
router.get("/", authMiddleware, expenseController.getAllExpenses);
router.get("/:id", authMiddleware, expenseController.getExpenseById);
router.post("/", authMiddleware, expenseController.createExpense);
router.get("/dates/range", authMiddleware, expenseController.getExpensesByDateRange);
router.get("/category/:category", authMiddleware, expenseController.getExpensesByCategory);
router.get("/summary/daily", authMiddleware, expenseController.getDailySummary);
router.get("/summary/daterange", authMiddleware, expenseController.getDateRangeSummary);
router.get("/summary/weekly", authMiddleware, expenseController.getWeeklySummary);
router.get("/summary/monthly", authMiddleware, expenseController.getMonthlySummary);
router.get("/payment/:paymentMethod", authMiddleware, expenseController.getExpensesByPaymentMethod);
router.get("/total/period", authMiddleware, expenseController.getTotalExpenses);
router.get("/categories/list", authMiddleware, expenseController.getCategories);
router.put("/:id", authMiddleware, expenseController.updateExpense);
router.delete("/:id", authMiddleware, expenseController.deleteExpense);

module.exports = router;
