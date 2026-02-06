const express = require("express");
const router = express.Router();
const salesController = require("../controllers/salesController");
const authMiddleware = require("../middleware/auth");

// All sales routes require authentication
router.get("/", authMiddleware, salesController.getAllSales);
router.get("/range/dates", authMiddleware, salesController.getSalesByDateRange);
router.get("/summary/daily", authMiddleware, salesController.getDailySummary);
router.get("/customer/:customerId", authMiddleware, salesController.getSalesByCustomer);
router.get("/:id", authMiddleware, salesController.getSaleById);
router.post("/", authMiddleware, salesController.createSale);
router.patch("/:id/payment", authMiddleware, salesController.updateSalePayment);
router.delete("/:id", authMiddleware, salesController.deleteSale);

module.exports = router;
