const Debt = require("../models/Debt");
const DebtPayment = require("../models/DebtPayment");
const Customer = require("../models/Customer");

const debtController = {
  // Get all debts
  getAllDebts: async (req, res) => {
    try {
      const debts = await Debt.getAll();
      res.json(debts);
    } catch (error) {
      res.status(500).json({ message: "Server error", error: error.message });
    }
  },

  // Get debt by ID
  getDebtById: async (req, res) => {
    try {
      const { id } = req.params;
      
      if (!id || isNaN(id) || id <= 0) {
        return res.status(400).json({ message: "Invalid debt ID" });
      }
      
      const debt = await Debt.findById(id);
      
      if (!debt) {
        return res.status(404).json({ message: "Debt not found" });
      }
      
      res.json(debt);
    } catch (error) {
      res.status(500).json({ message: "Server error", error: error.message });
    }
  },

  // Create new debt
  createDebt: async (req, res) => {
    try {
      const { customer_id, sale_id, total_debt_amount, debt_date, due_date, notes } = req.body;
      
      // Validate required fields
      if (!customer_id || !total_debt_amount || !debt_date) {
        return res.status(400).json({ 
          message: "Missing required fields: customer_id, total_debt_amount, debt_date" 
        });
      }
      
      // Validate amounts
      if (total_debt_amount <= 0) {
        return res.status(400).json({ 
          message: "Total debt amount must be positive" 
        });
      }
      
      // Check if customer exists
      const customer = await Customer.findById(customer_id);
      if (!customer) {
        return res.status(404).json({ message: "Customer not found" });
      }
      
      // Prepare debt data
      const debtData = {
        customer_id,
        sale_id: sale_id || null,
        total_debt_amount: parseFloat(total_debt_amount),
        amount_paid: 0,
        remaining_balance: parseFloat(total_debt_amount),
        status: 'pending',
        debt_date,
        due_date: due_date || null,
        notes: notes || null
      };
      
      // Create the debt
      const debtId = await Debt.create(debtData);
      
      // Update customer's total debt
      await Customer.updateTotalDebt(customer_id, parseFloat(total_debt_amount));
      
      res.status(201).json({ 
        message: "Debt recorded successfully", 
        debtId,
        debt: { id: debtId, ...debtData }
      });
    } catch (error) {
      res.status(500).json({ message: "Server error", error: error.message });
    }
  },

  // Record debt payment
  recordPayment: async (req, res) => {
    try {
      const { debt_id, amount_paid, payment_date, payment_method, notes } = req.body;
      
      // Validate required fields
      if (!debt_id || !amount_paid || !payment_date) {
        return res.status(400).json({ 
          message: "Missing required fields: debt_id, amount_paid, payment_date" 
        });
      }
      
      // Validate amount
      if (amount_paid <= 0) {
        return res.status(400).json({ 
          message: "Payment amount must be positive" 
        });
      }
      
      // Get debt details
      const debt = await Debt.findById(debt_id);
      if (!debt) {
        return res.status(404).json({ message: "Debt not found" });
      }
      
      // Check if payment exceeds remaining balance
      if (amount_paid > debt.remaining_balance) {
        return res.status(400).json({ 
          message: `Payment amount exceeds remaining balance. Remaining: ${debt.remaining_balance}` 
        });
      }
      
      // Validate payment method
      const validPaymentMethods = ["cash", "mobile_money", "bank_transfer", "other"];
      if (payment_method && !validPaymentMethods.includes(payment_method)) {
        return res.status(400).json({ 
          message: "Invalid payment method. Must be: cash, mobile_money, bank_transfer, or other" 
        });
      }
      
      // Prepare payment data
      const paymentData = {
        debt_id,
        amount_paid: parseFloat(amount_paid),
        payment_date,
        payment_method: payment_method || 'cash',
        received_by: req.user?.id || 1,
        notes: notes || null
      };
      
      // Create the payment
      const paymentId = await DebtPayment.create(paymentData);
      
      // Calculate new debt status
      const newAmountPaid = debt.amount_paid + parseFloat(amount_paid);
      const newRemainingBalance = debt.remaining_balance - parseFloat(amount_paid);
      let newStatus = debt.status;
      
      if (newRemainingBalance <= 0) {
        newStatus = 'fully_paid';
      } else if (newAmountPaid > 0) {
        newStatus = 'partially_paid';
      }
      
      // Update debt status and balance
      await Debt.updateStatus(debt_id, parseFloat(amount_paid), newStatus);
      
      // Update customer's total debt
      await Customer.updateTotalDebt(debt.customer_id, -parseFloat(amount_paid));
      
      res.status(201).json({ 
        message: "Payment recorded successfully", 
        paymentId,
        payment: { id: paymentId, ...paymentData },
        updatedDebt: {
          debt_id,
          new_status: newStatus,
          amount_paid: newAmountPaid,
          remaining_balance: newRemainingBalance
        }
      });
    } catch (error) {
      res.status(500).json({ message: "Server error", error: error.message });
    }
  },

  // Get debts by customer
  getDebtsByCustomer: async (req, res) => {
    try {
      const { customerId } = req.params;
      
      if (!customerId || isNaN(customerId) || customerId <= 0) {
        return res.status(400).json({ message: "Invalid customer ID" });
      }
      
      const debts = await Debt.getByCustomer(customerId);
      res.json(debts);
    } catch (error) {
      res.status(500).json({ message: "Server error", error: error.message });
    }
  },

  // Get debts by status
  getDebtsByStatus: async (req, res) => {
    try {
      const { status } = req.params;
      
      const validStatuses = ["pending", "partially_paid", "fully_paid"];
      if (!validStatuses.includes(status)) {
        return res.status(400).json({ 
          message: "Invalid status. Must be: pending, partially_paid, or fully_paid" 
        });
      }
      
      const debts = await Debt.getByStatus(status);
      res.json(debts);
    } catch (error) {
      res.status(500).json({ message: "Server error", error: error.message });
    }
  },

  // Get debt summary
  getDebtSummary: async (req, res) => {
    try {
      const summary = await Debt.getDebtSummary();
      res.json(summary);
    } catch (error) {
      res.status(500).json({ message: "Server error", error: error.message });
    }
  },

  // Get overdue debts
  getOverdueDebts: async (req, res) => {
    try {
      const overdueDebts = await Debt.getOverdueDebts();
      res.json(overdueDebts);
    } catch (error) {
      res.status(500).json({ message: "Server error", error: error.message });
    }
  },

  // Get debt payments
  getDebtPayments: async (req, res) => {
    try {
      const { debtId } = req.params;
      
      if (!debtId || isNaN(debtId) || debtId <= 0) {
        return res.status(400).json({ message: "Invalid debt ID" });
      }
      
      const payments = await DebtPayment.getByDebtId(debtId);
      res.json(payments);
    } catch (error) {
      res.status(500).json({ message: "Server error", error: error.message });
    }
  },

  // Update debt
  updateDebt: async (req, res) => {
    try {
      const { id } = req.params;
      const { total_debt_amount, amount_paid, remaining_balance, status, due_date, notes } = req.body;
      
      if (!id || isNaN(id) || id <= 0) {
        return res.status(400).json({ message: "Invalid debt ID" });
      }
      
      // Check if debt exists
      const existingDebt = await Debt.findById(id);
      if (!existingDebt) {
        return res.status(404).json({ message: "Debt not found" });
      }
      
      // Validate status
      const validStatuses = ["pending", "partially_paid", "fully_paid"];
      if (status && !validStatuses.includes(status)) {
        return res.status(400).json({ 
          message: "Invalid status. Must be: pending, partially_paid, or fully_paid" 
        });
      }
      
      const debtData = {
        total_debt_amount: total_debt_amount || existingDebt.total_debt_amount,
        amount_paid: amount_paid || existingDebt.amount_paid,
        remaining_balance: remaining_balance || existingDebt.remaining_balance,
        status: status || existingDebt.status,
        due_date: due_date || existingDebt.due_date,
        notes: notes !== undefined ? notes : existingDebt.notes
      };
      
      const result = await Debt.update(id, debtData);
      
      if (result === 0) {
        return res.status(404).json({ message: "Debt not found" });
      }
      
      res.json({ 
        message: "Debt updated successfully",
        debt: { id: parseInt(id), ...debtData }
      });
    } catch (error) {
      res.status(500).json({ message: "Server error", error: error.message });
    }
  },

  // Delete debt
  deleteDebt: async (req, res) => {
    try {
      const { id } = req.params;
      const { force_delete } = req.query;
      
      if (!id || isNaN(id) || id <= 0) {
        return res.status(400).json({ message: "Invalid debt ID" });
      }
      
      // Check if debt exists
      const existingDebt = await Debt.findById(id);
      if (!existingDebt) {
        return res.status(404).json({ message: "Debt not found" });
      }
      
      // Check if debt has payments
      const payments = await DebtPayment.getByDebtId(id);
      if (payments.length > 0) {
        if (!force_delete) {
          return res.status(423).json({
            message: "Debt has payment history and cannot be deleted directly",
            dependencies: { payments: payments.length },
            instructions: { force_delete: "To force delete, add ?force_delete=true" }
          });
        }

        await DebtPayment.deleteByDebtId(id);
      }
      
      const result = await Debt.delete(id);
      
      if (result === 0) {
        return res.status(404).json({ message: "Debt not found" });
      }
      
      // Update customer's total debt
      await Customer.updateTotalDebt(existingDebt.customer_id, -Number(existingDebt.remaining_balance || 0));
      
      res.json({ message: force_delete ? "Debt force deleted successfully" : "Debt deleted successfully", force_delete: force_delete || false });
    } catch (error) {
      res.status(500).json({ message: "Server error", error: error.message });
    }
  }
};

module.exports = debtController;
