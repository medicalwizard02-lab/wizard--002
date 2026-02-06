const Refilling = require("../models/Refilling");
const GasType = require("../models/GasType");

const refillingController = {
  // Get all sent refilling
  getAllSent: async (req, res) => {
    try {
      const sentRefilling = await Refilling.getAllSent();
      res.json(sentRefilling);
    } catch (error) {
      res.status(500).json({ message: "Server error", error: error.message });
    }
  },

  // Get all received refilling
  getAllReceived: async (req, res) => {
    try {
      const receivedRefilling = await Refilling.getAllReceived();
      res.json(receivedRefilling);
    } catch (error) {
      res.status(500).json({ message: "Server error", error: error.message });
    }
  },

  // Get sent refilling by ID
  getSentById: async (req, res) => {
    try {
      const { id } = req.params;
      
      if (!id || isNaN(id) || id <= 0) {
        return res.status(400).json({ message: "Invalid sent refilling ID" });
      }
      
      const sentRefilling = await Refilling.getSentById(id);
      
      if (!sentRefilling) {
        return res.status(404).json({ message: "Sent refilling not found" });
      }
      
      res.json(sentRefilling);
    } catch (error) {
      res.status(500).json({ message: "Server error", error: error.message });
    }
  },

  // Get received refilling by ID
  getReceivedById: async (req, res) => {
    try {
      const { id } = req.params;
      
      if (!id || isNaN(id) || id <= 0) {
        return res.status(400).json({ message: "Invalid received refilling ID" });
      }
      
      const receivedRefilling = await Refilling.getReceivedById(id);
      
      if (!receivedRefilling) {
        return res.status(404).json({ message: "Received refilling not found" });
      }
      
      res.json(receivedRefilling);
    } catch (error) {
      res.status(500).json({ message: "Server error", error: error.message });
    }
  },

  // Send cylinders for refilling
  sendForRefilling: async (req, res) => {
    try {
      const { gas_id, quantity_sent, send_date, expected_return_date, supplier_name, cost_per_unit, total_cost, notes } = req.body;
      
      // Validate required fields
      if (!gas_id || !quantity_sent || !send_date) {
        return res.status(400).json({ 
          message: "Missing required fields: gas_id, quantity_sent, send_date" 
        });
      }
      
      // Validate quantity
      if (quantity_sent <= 0) {
        return res.status(400).json({ 
          message: "Quantity sent must be positive" 
        });
      }
      
      // Check if gas exists
      const gasType = await GasType.findById(gas_id);
      if (!gasType) {
        return res.status(404).json({ message: "Gas type not found" });
      }
      
      // Check stock availability
      if (gasType.current_stock < quantity_sent) {
        return res.status(400).json({ 
          message: `Insufficient stock. Available: ${gasType.current_stock}, Requested: ${quantity_sent}` 
        });
      }
      
      // Validate cost calculations
      if (cost_per_unit && total_cost) {
        const calculatedCost = parseFloat(cost_per_unit) * parseInt(quantity_sent);
        if (Math.abs(calculatedCost - parseFloat(total_cost)) > 0.01) {
          return res.status(400).json({ 
            message: "Total cost doesn't match cost per unit × quantity" 
          });
        }
      }
      
      // Prepare refilling data
      const refillingData = {
        gas_id,
        quantity_sent: parseInt(quantity_sent),
        send_date,
        expected_return_date: expected_return_date || null,
        supplier_name: supplier_name || null,
        cost_per_unit: cost_per_unit ? parseFloat(cost_per_unit) : null,
        total_cost: total_cost ? parseFloat(total_cost) : null,
        sent_by: req.user?.id || 1,
        notes: notes || null
      };
      
      // Create the sent refilling record
      const sentId = await Refilling.createSent(refillingData);
      
      // Update gas stock (remove from current stock)
      await GasType.updateStock(gas_id, -parseInt(quantity_sent));
      
      res.status(201).json({ 
        message: "Cylinders sent for refilling successfully", 
        sentId,
        refilling: { id: sentId, ...refillingData }
      });
    } catch (error) {
      res.status(500).json({ message: "Server error", error: error.message });
    }
  },

  // Receive refilled cylinders
  receiveRefilled: async (req, res) => {
    try {
      const { sent_id, gas_id, quantity_received, receive_date, condition_notes } = req.body;
      
      // Validate required fields
      if (!sent_id || !gas_id || !quantity_received || !receive_date) {
        return res.status(400).json({ 
          message: "Missing required fields: sent_id, gas_id, quantity_received, receive_date" 
        });
      }
      
      // Validate quantity
      if (quantity_received <= 0) {
        return res.status(400).json({ 
          message: "Quantity received must be positive" 
        });
      }
      
      // Check if sent refilling exists
      const sentRefilling = await Refilling.getSentById(sent_id);
      if (!sentRefilling) {
        return res.status(404).json({ message: "Sent refilling record not found" });
      }
      
      // Check if gas ID matches
      if (sentRefilling.gas_id !== parseInt(gas_id)) {
        return res.status(400).json({ message: "Gas ID doesn't match the sent refilling record" });
      }
      
      // Get total received for this sent record
      const receivedRecords = await Refilling.getReceivedBySentId(sent_id);
      const totalReceived = receivedRecords.reduce((sum, record) => sum + record.quantity_received, 0);
      
      // Check if receiving more than sent
      if (totalReceived + parseInt(quantity_received) > sentRefilling.quantity_sent) {
        return res.status(400).json({ 
          message: `Cannot receive more than sent. Sent: ${sentRefilling.quantity_sent}, Already received: ${totalReceived}, Requested: ${quantity_received}` 
        });
      }
      
      // Prepare received data
      const receivedData = {
        sent_id,
        gas_id,
        quantity_received: parseInt(quantity_received),
        receive_date,
        received_by: req.user?.id || 1,
        condition_notes: condition_notes || null
      };
      
      // Create the received record
      const receivedId = await Refilling.createReceived(receivedData);
      
      // Update gas stock (add to current stock)
      await GasType.updateStock(gas_id, parseInt(quantity_received));
      
      // Update sent refilling status
      const newTotalReceived = totalReceived + parseInt(quantity_received);
      let newStatus = 'sent';
      
      if (newTotalReceived >= sentRefilling.quantity_sent) {
        newStatus = 'fully_received';
      } else if (newTotalReceived > 0) {
        newStatus = 'partially_received';
      }
      
      await Refilling.updateSentStatus(sent_id, newStatus);
      
      res.status(201).json({ 
        message: "Refilled cylinders received successfully", 
        receivedId,
        received: { id: receivedId, ...receivedData },
        updatedSent: {
          sent_id,
          new_status: newStatus,
          total_received: newTotalReceived,
          total_sent: sentRefilling.quantity_sent
        }
      });
    } catch (error) {
      res.status(500).json({ message: "Server error", error: error.message });
    }
  },

  // Get sent refilling by status
  getSentByStatus: async (req, res) => {
    try {
      const { status } = req.params;
      
      const validStatuses = ["sent", "partially_received", "fully_received"];
      if (!validStatuses.includes(status)) {
        return res.status(400).json({ 
          message: "Invalid status. Must be: sent, partially_received, or fully_received" 
        });
      }
      
      const sentRefilling = await Refilling.getSentByStatus(status);
      res.json(sentRefilling);
    } catch (error) {
      res.status(500).json({ message: "Server error", error: error.message });
    }
  },

  // Get pending refilling
  getPendingRefilling: async (req, res) => {
    try {
      const pendingRefilling = await Refilling.getPendingRefilling();
      res.json(pendingRefilling);
    } catch (error) {
      res.status(500).json({ message: "Server error", error: error.message });
    }
  },

  // Get refilling summary
  getRefillingSummary: async (req, res) => {
    try {
      const summary = await Refilling.getRefillingSummary();
      res.json(summary);
    } catch (error) {
      res.status(500).json({ message: "Server error", error: error.message });
    }
  },

  // Get received by sent ID
  getReceivedBySentId: async (req, res) => {
    try {
      const { sentId } = req.params;
      
      if (!sentId || isNaN(sentId) || sentId <= 0) {
        return res.status(400).json({ message: "Invalid sent refilling ID" });
      }
      
      const received = await Refilling.getReceivedBySentId(sentId);
      res.json(received);
    } catch (error) {
      res.status(500).json({ message: "Server error", error: error.message });
    }
  },

  // Get sent by date range
  getSentByDateRange: async (req, res) => {
    try {
      const { start_date, end_date } = req.query;
      
      if (!start_date || !end_date) {
        return res.status(400).json({ 
          message: "Both start_date and end_date are required" 
        });
      }
      
      const sentRefilling = await Refilling.getSentByDateRange(start_date, end_date);
      res.json(sentRefilling);
    } catch (error) {
      res.status(500).json({ message: "Server error", error: error.message });
    }
  },

  // Get received by date range
  getReceivedByDateRange: async (req, res) => {
    try {
      const { start_date, end_date } = req.query;
      
      if (!start_date || !end_date) {
        return res.status(400).json({ 
          message: "Both start_date and end_date are required" 
        });
      }
      
      const receivedRefilling = await Refilling.getReceivedByDateRange(start_date, end_date);
      res.json(receivedRefilling);
    } catch (error) {
      res.status(500).json({ message: "Server error", error: error.message });
    }
  },

  deleteReceived: async (req, res) => {
    try {
      const { id } = req.params;
      if (!id || isNaN(id) || id <= 0) {
        return res.status(400).json({ message: "Invalid received refilling ID" });
      }

      const received = await Refilling.getReceivedById(id);
      if (!received) {
        return res.status(404).json({ message: "Received refilling not found" });
      }

      await GasType.updateStock(received.gas_id, -parseInt(received.quantity_received));
      await Refilling.deleteReceived(id);

      const sent = await Refilling.getSentById(received.sent_id);
      if (sent) {
        const remainingReceived = await Refilling.getReceivedBySentId(received.sent_id);
        const totalReceived = remainingReceived.reduce((sum, r) => sum + Number(r.quantity_received || 0), 0);

        let newStatus = "sent";
        if (totalReceived >= Number(sent.quantity_sent || 0)) {
          newStatus = "fully_received";
        } else if (totalReceived > 0) {
          newStatus = "partially_received";
        }
        await Refilling.updateSentStatus(received.sent_id, newStatus);
      }

      res.json({ message: "Received refilling deleted successfully" });
    } catch (error) {
      res.status(500).json({ message: "Server error", error: error.message });
    }
  },

  deleteSent: async (req, res) => {
    try {
      const { id } = req.params;
      const { force_delete } = req.query;

      if (!id || isNaN(id) || id <= 0) {
        return res.status(400).json({ message: "Invalid sent refilling ID" });
      }

      const sent = await Refilling.getSentById(id);
      if (!sent) {
        return res.status(404).json({ message: "Sent refilling not found" });
      }

      const receivedRecords = await Refilling.getReceivedBySentId(id);
      if (receivedRecords.length > 0 && !force_delete) {
        return res.status(423).json({
          message: "Sent refilling has received records and cannot be deleted directly",
          dependencies: { received: receivedRecords.length },
          instructions: { force_delete: "To force delete, add ?force_delete=true" }
        });
      }

      const totalReceived = receivedRecords.reduce((sum, r) => sum + Number(r.quantity_received || 0), 0);
      if (totalReceived > 0) {
        await GasType.updateStock(sent.gas_id, -parseInt(totalReceived));
        await Refilling.deleteReceivedBySentId(id);
      }

      await GasType.updateStock(sent.gas_id, parseInt(sent.quantity_sent));
      await Refilling.deleteSent(id);

      res.json({
        message: force_delete ? "Sent refilling force deleted successfully" : "Sent refilling deleted successfully",
        force_delete: force_delete || false
      });
    } catch (error) {
      res.status(500).json({ message: "Server error", error: error.message });
    }
  }
};

module.exports = refillingController;
