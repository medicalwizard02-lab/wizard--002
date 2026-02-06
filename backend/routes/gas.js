const express = require("express");
const router = express.Router();
const gasController = require("../controllers/gasController");
const authMiddleware = require("../middleware/auth");
const upload = require("../middleware/upload");

// Public routes (no auth required)
router.get("/", gasController.getAllGasTypes);
router.get("/:id", gasController.getGasTypeById);

// Protected routes (auth required)
router.post("/", authMiddleware, upload.single("image"), gasController.createGasType);
router.put("/:id", authMiddleware, upload.single("image"), gasController.updateGasType);
router.delete("/:id", authMiddleware, gasController.deleteGasType);
router.patch("/:id/stock", authMiddleware, gasController.updateStock);

module.exports = router;
