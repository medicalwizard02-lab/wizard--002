const Sale = require("../models/Sale");
const GasType = require("../models/GasType");
const Debt = require("../models/Debt");
const DebtPayment = require("../models/DebtPayment");
const Customer = require("../models/Customer");

const salesController = {
  // Get all sales
  getAllSales: async (req, res) => {
    try {
      const sales = await Sale.getAll();
      res.json(sales);
    } catch (error) {
      res.status(500).json({ message: "Server error", error: error.message });
    }
  },

  // Get sale by ID
  getSaleById: async (req, res) => {
    try {
      const { id } = req.params;
      
      if (!id || isNaN(id) || id <= 0) {
        return res.status(400).json({ message: "Invalid sale ID" });
      }
      
      const sale = await Sale.findById(id);
      
      if (!sale) {
        return res.status(404).json({ message: "Sale not found" });
      }
      
      res.json(sale);
    } catch (error) {
      res.status(500).json({ message: "Server error", error: error.message });
    }
  },

  // Create new sale
  createSale: async (req, res) => {
    try {
      const { customer_id, gas_id, quantity, unit_price, total_amount, payment_status, amount_paid, sale_date, notes } = req.body;
      
      // Validate required fields
      if (!gas_id || !quantity || !unit_price || !total_amount) {
        return res.status(400).json({ 
          message: "Missing required fields: gas_id, quantity, unit_price, total_amount" 
        });
      }
      
      // Validate quantity and amounts
      if (quantity <= 0 || unit_price <= 0 || total_amount <= 0) {
        return res.status(400).json({ 
          message: "Quantity and amounts must be positive numbers" 
        });
      }
      
      // Check if gas exists and get current stock
      const gasType = await GasType.findById(gas_id);
      if (!gasType) {
        return res.status(404).json({ message: "Gas type not found" });
      }
      
      // Check stock availability
      if (gasType.current_stock < quantity) {
        return res.status(400).json({ 
          message: `Insufficient stock. Available: ${gasType.current_stock}, Requested: ${quantity}` 
        });
      }
      
      // Validate payment status
      const validPaymentStatuses = ["paid", "partial", "debt"];
      if (payment_status && !validPaymentStatuses.includes(payment_status)) {
        return res.status(400).json({ 
          message: "Invalid payment status. Must be: paid, partial, or debt" 
        });
      }
      
      // Validate amount paid for partial payments
      if (payment_status === "partial") {
        if (!amount_paid || amount_paid <= 0 || amount_paid >= total_amount) {
          return res.status(400).json({ 
            message: "For partial payment, amount_paid must be greater than 0 and less than total_amount" 
          });
        }
      }
      
      // Prepare sale data
      const saleData = {
        customer_id: customer_id || null,
        gas_id,
        quantity: parseInt(quantity),
        unit_price: parseFloat(unit_price),
        total_amount: parseFloat(total_amount),
        payment_status: payment_status || "paid",
        amount_paid: payment_status === "paid" ? parseFloat(total_amount) : (parseFloat(amount_paid) || 0),
        sale_date: sale_date || undefined,
        notes: notes || null,
        recorded_by: req.user?.id || 1
      };
      
      // Create the sale
      const saleId = await Sale.create(saleData);

      // Create linked debt record if needed
      if ((saleData.payment_status === "debt" || saleData.payment_status === "partial") && saleData.customer_id) {
        const remaining = saleData.total_amount - (saleData.amount_paid || 0);
        if (remaining > 0) {
          const debtData = {
            customer_id: saleData.customer_id,
            sale_id: saleId,
            total_debt_amount: saleData.total_amount,
            amount_paid: saleData.amount_paid || 0,
            remaining_balance: remaining,
            status: saleData.payment_status === "partial" ? "partially_paid" : "pending",
            debt_date: saleData.sale_date || new Date().toISOString().split("T")[0],
            due_date: null,
            notes: saleData.notes || null,
          };
          await Debt.create(debtData);
          await Customer.updateTotalDebt(saleData.customer_id, remaining);
        }
      }
      
      // Update gas stock
      await GasType.updateStock(gas_id, -parseInt(quantity));
      
      res.status(201).json({ 
        message: "Sale recorded successfully", 
        saleId,
        sale: { id: saleId, ...saleData }
      });
    } catch (error) {
      res.status(500).json({ message: "Server error", error: error.message });
    }
  },

  // Update sale payment status (e.g. debt -> paid)
  updateSalePayment: async (req, res) => {
    try {
      const { id } = req.params;
      const { payment_status, amount_paid, payment_date, payment_method, notes } = req.body;

      if (!id || isNaN(id) || id <= 0) {
        return res.status(400).json({ message: "Invalid sale ID" });
      }

      const sale = await Sale.findById(id);
      if (!sale) {
        return res.status(404).json({ message: "Sale not found" });
      }

      const validPaymentStatuses = ["paid", "partial", "debt"];
      if (!payment_status || !validPaymentStatuses.includes(payment_status)) {
        return res.status(400).json({ message: "Invalid payment status. Must be: paid, partial, or debt" });
      }

      let newAmountPaid = 0;
      if (payment_status === "paid") {
        newAmountPaid = parseFloat(sale.total_amount);
      } else if (payment_status === "partial") {
        if (!amount_paid || amount_paid <= 0 || amount_paid >= sale.total_amount) {
          return res.status(400).json({ message: "For partial payment, amount_paid must be > 0 and < total_amount" });
        }
        newAmountPaid = parseFloat(amount_paid);
      } else {
        newAmountPaid = 0;
      }

      const updated = await Sale.updatePayment(id, payment_status, newAmountPaid);
      if (updated === 0) {
        return res.status(404).json({ message: "Sale not found" });
      }

      // Sync debt when marking paid
      if (payment_status === "paid" && sale.customer_id) {
        const debt = await Debt.findBySaleId(id);
        if (debt && Number(debt.remaining_balance) > 0) {
          const payDate = payment_date || new Date().toISOString().split("T")[0];
          const method = payment_method || "cash";

          await DebtPayment.create({
            debt_id: debt.debt_id,
            amount_paid: Number(debt.remaining_balance),
            payment_date: payDate,
            payment_method: method,
            received_by: req.user?.id || 1,
            notes: notes || null,
          });

          await Debt.updateStatus(debt.debt_id, Number(debt.remaining_balance), "fully_paid");
          await Customer.updateTotalDebt(sale.customer_id, -Number(debt.remaining_balance));
        }
      }

      res.json({ message: "Sale payment updated successfully" });
    } catch (error) {
      res.status(500).json({ message: "Server error", error: error.message });
    }
  },

  // Get sales by date range
  getSalesByDateRange: async (req, res) => {
    try {
      const { start_date, end_date } = req.query;
      
      if (!start_date || !end_date) {
        return res.status(400).json({ 
          message: "Both start_date and end_date are required" 
        });
      }
      
      const sales = await Sale.getByDateRange(start_date, end_date);
      res.json(sales);
    } catch (error) {
      res.status(500).json({ message: "Server error", error: error.message });
    }
  },

  // Get daily sales summary
  getDailySummary: async (req, res) => {
    try {
      const { date } = req.query;
      
      if (!date) {
        return res.status(400).json({ 
          message: "Date parameter is required (format: YYYY-MM-DD)" 
        });
      }
      
      const summary = await Sale.getDailySummary(date);
      res.json(summary);
    } catch (error) {
      res.status(500).json({ message: "Server error", error: error.message });
    }
  },

  // Get sales by customer
  getSalesByCustomer: async (req, res) => {
    try {
      const { customerId } = req.params;
      
      if (!customerId || isNaN(customerId) || customerId <= 0) {
        return res.status(400).json({ message: "Invalid customer ID" });
      }
      
      const sales = await Sale.getByCustomer(customerId);
      res.json(sales);
    } catch (error) {
      res.status(500).json({ message: "Server error", error: error.message });
    }
  },

  // Delete sale (restore stock, handle linked debt)
  deleteSale: async (req, res) => {
    try {
      const { id } = req.params;

      if (!id || isNaN(id) || id <= 0) {
        return res.status(400).json({ message: "Invalid sale ID" });
      }

      const sale = await Sale.findById(id);
      if (!sale) {
        return res.status(404).json({ message: "Sale not found" });
      }

      const debt = await Debt.findBySaleId(id);
      if (debt) {
        const payments = await DebtPayment.getByDebtId(debt.debt_id);
        if (payments.length > 0) {
          return res.status(423).json({
            message: "Sale has linked debt with payments and cannot be deleted",
            dependencies: { debt_id: debt.debt_id, payments: payments.length }
          });
        }

        if (sale.customer_id && Number(debt.remaining_balance) > 0) {
          await Customer.updateTotalDebt(sale.customer_id, -Number(debt.remaining_balance));
        }
        await Debt.delete(debt.debt_id);
      }

      await GasType.updateStock(sale.gas_id, parseInt(sale.quantity));

      const result = await Sale.delete(id);
      if (result === 0) {
        return res.status(404).json({ message: "Sale not found" });
      }

      res.json({ message: "Sale deleted successfully" });
    } catch (error) {
      res.status(500).json({ message: "Server error", error: error.message });
    }
  }
};

module.exports = salesController;
