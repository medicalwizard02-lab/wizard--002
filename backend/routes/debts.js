const express = require("express");
const router = express.Router();
const debtController = require("../controllers/debtController");
const authMiddleware = require("../middleware/auth");

// All debt routes require authentication
router.get("/", authMiddleware, debtController.getAllDebts);
router.get("/:id", authMiddleware, debtController.getDebtById);
router.post("/", authMiddleware, debtController.createDebt);
router.post("/:id/payment", authMiddleware, debtController.recordPayment);
router.get("/customer/:customerId", authMiddleware, debtController.getDebtsByCustomer);
router.get("/status/:status", authMiddleware, debtController.getDebtsByStatus);
router.get("/summary/total", authMiddleware, debtController.getDebtSummary);
router.get("/overdue/list", authMiddleware, debtController.getOverdueDebts);
router.get("/:id/payments", authMiddleware, debtController.getDebtPayments);
router.put("/:id", authMiddleware, debtController.updateDebt);
router.delete("/:id", authMiddleware, debtController.deleteDebt);

module.exports = router;
