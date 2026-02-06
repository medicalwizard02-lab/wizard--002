const GasType = require("../models/GasType");

const gasController = {
  // Get all gas types
  getAllGasTypes: async (req, res) => {
    try {
      const gasTypes = await GasType.getAll();
      res.json(gasTypes);
    } catch (error) {
      res.status(500).json({ message: "Server error", error: error.message });
    }
  },

  // Get gas type by ID
  getGasTypeById: async (req, res) => {
    try {
      const { id } = req.params;
      const gasType = await GasType.findById(id);
      
      if (!gasType) {
        return res.status(404).json({ message: "Gas type not found" });
      }
      
      res.json(gasType);
    } catch (error) {
      res.status(500).json({ message: "Server error", error: error.message });
    }
  },

  // Create new gas type
  createGasType: async (req, res) => {
    try {
      const { gas_name, price_per_kg, weight_kg, current_stock, reorder_level, description } = req.body;
      
      // Get image URL if file was uploaded
      const image_url = req.file ? `/uploads/gas-images/${req.file.filename}` : null;
      
      const gasData = {
        gas_name: gas_name || null,
        price_per_kg: price_per_kg || 0,
        weight_kg: weight_kg || 0,
        current_stock: current_stock ? parseInt(current_stock) : 0,
        reorder_level: reorder_level !== undefined && reorder_level !== null && reorder_level !== "" ? parseInt(reorder_level) : undefined,
        description: description || null,
        image_url: image_url
      };
      
      const gasId = await GasType.create(gasData);
      res.status(201).json({ message: "Gas type created successfully", gasId });
    } catch (error) {
      res.status(500).json({ message: "Server error", error: error.message });
    }
  },

  // Update gas type
  updateGasType: async (req, res) => {
    try {
      const { id } = req.params;
      const { gas_name, price_per_kg, weight_kg, current_stock, reorder_level, description } = req.body;
      
      // Get image URL if file was uploaded
      const image_url = req.file ? `/uploads/gas-images/${req.file.filename}` : req.body.image_url;
      
      const gasData = {
        gas_name: gas_name || null,
        price_per_kg: price_per_kg || 0,
        weight_kg: weight_kg || 0,
        current_stock: current_stock ? parseInt(current_stock) : 0,
        reorder_level: reorder_level !== undefined && reorder_level !== null && reorder_level !== "" ? parseInt(reorder_level) : undefined,
        description: description || null,
        image_url: image_url || null
      };
      
      const result = await GasType.update(id, gasData);
      
      if (result === 0) {
        return res.status(404).json({ message: "Gas type not found" });
      }
      
      res.json({ message: "Gas type updated successfully" });
    } catch (error) {
      res.status(500).json({ message: "Server error", error: error.message });
    }
  },

  // Delete gas type
  deleteGasType: async (req, res) => {
    try {
      const { id } = req.params;
      const result = await GasType.delete(id);
      
      if (result === 0) {
        return res.status(404).json({ message: "Gas type not found" });
      }
      
      res.json({ message: "Gas type deleted successfully" });
    } catch (error) {
      res.status(500).json({ message: "Server error", error: error.message });
    }
  },

  // Update stock
  updateStock: async (req, res) => {
    try {
      const { id } = req.params;
      const { quantity } = req.body;
      
      const result = await GasType.updateStock(id, parseInt(quantity));
      
      if (result === 0) {
        return res.status(404).json({ message: "Gas type not found" });
      }
      
      res.json({ message: "Stock updated successfully" });
    } catch (error) {
      res.status(500).json({ message: "Server error", error: error.message });
    }
  }
};

module.exports = gasController;
