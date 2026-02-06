const express = require("express");
const router = express.Router();
const refillingController = require("../controllers/refillingController");
const authMiddleware = require("../middleware/auth");

// All refilling routes require authentication
router.get("/sent", authMiddleware, refillingController.getAllSent);
router.get("/received", authMiddleware, refillingController.getAllReceived);
router.get("/sent/:id", authMiddleware, refillingController.getSentById);
router.get("/received/:id", authMiddleware, refillingController.getReceivedById);
router.delete("/sent/:id", authMiddleware, refillingController.deleteSent);
router.delete("/received/:id", authMiddleware, refillingController.deleteReceived);
router.post("/send", authMiddleware, refillingController.sendForRefilling);
router.post("/receive", authMiddleware, refillingController.receiveRefilled);
router.get("/sent/status/:status", authMiddleware, refillingController.getSentByStatus);
router.get("/pending", authMiddleware, refillingController.getPendingRefilling);
router.get("/summary", authMiddleware, refillingController.getRefillingSummary);
router.get("/sent/:sentId/received", authMiddleware, refillingController.getReceivedBySentId);
router.get("/sent/dates/range", authMiddleware, refillingController.getSentByDateRange);
router.get("/received/dates/range", authMiddleware, refillingController.getReceivedByDateRange);

module.exports = router;
