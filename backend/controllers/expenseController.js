const Expense = require("../models/Expense");

const expenseController = {
  // Get all expenses
  getAllExpenses: async (req, res) => {
    try {
      const expenses = await Expense.getAll();
      res.json(expenses);
    } catch (error) {
      res.status(500).json({ message: "Server error", error: error.message });
    }
  },

  // Get expense by ID
  getExpenseById: async (req, res) => {
    try {
      const { id } = req.params;
      
      if (!id || isNaN(id) || id <= 0) {
        return res.status(400).json({ message: "Invalid expense ID" });
      }
      
      const expense = await Expense.findById(id);
      
      if (!expense) {
        return res.status(404).json({ message: "Expense not found" });
      }
      
      res.json(expense);
    } catch (error) {
      res.status(500).json({ message: "Server error", error: error.message });
    }
  },

  // Create new expense
  createExpense: async (req, res) => {
    try {
      const { expense_category, description, amount, expense_date, payment_method, receipt_url, notes } = req.body;
      
      // Validate required fields
      if (!expense_category || !description || !amount || !expense_date) {
        return res.status(400).json({ 
          message: "Missing required fields: expense_category, description, amount, expense_date" 
        });
      }
      
      // Validate amount
      if (amount <= 0) {
        return res.status(400).json({ 
          message: "Amount must be positive" 
        });
      }
      
      // Validate payment method
      const validPaymentMethods = ["cash", "mobile_money", "bank_transfer", "other"];
      if (payment_method && !validPaymentMethods.includes(payment_method)) {
        return res.status(400).json({ 
          message: "Invalid payment method. Must be: cash, mobile_money, bank_transfer, or other" 
        });
      }
      
      // Validate expense category
      const validCategories = [
        "Rent", "Salaries", "Transport", "Utilities", "Supplies", 
        "Maintenance", "Marketing", "Insurance", "Taxes", "Other"
      ];
      if (!validCategories.includes(expense_category)) {
        return res.status(400).json({ 
          message: "Invalid expense category. Must be one of: " + validCategories.join(", ")
        });
      }
      
      // Prepare expense data
      const expenseData = {
        expense_category,
        description,
        amount: parseFloat(amount),
        expense_date,
        payment_method: payment_method || 'cash',
        recorded_by: req.user?.id || 1,
        receipt_url: receipt_url || null,
        notes: notes || null
      };
      
      // Create the expense
      const expenseId = await Expense.create(expenseData);
      
      res.status(201).json({ 
        message: "Expense recorded successfully", 
        expenseId,
        expense: { id: expenseId, ...expenseData }
      });
    } catch (error) {
      res.status(500).json({ message: "Server error", error: error.message });
    }
  },

  // Get expenses by date range
  getExpensesByDateRange: async (req, res) => {
    try {
      const { start_date, end_date } = req.query;
      
      if (!start_date || !end_date) {
        return res.status(400).json({ 
          message: "Both start_date and end_date are required" 
        });
      }
      
      const expenses = await Expense.getByDateRange(start_date, end_date);
      res.json(expenses);
    } catch (error) {
      res.status(500).json({ message: "Server error", error: error.message });
    }
  },

  // Get expenses by category
  getExpensesByCategory: async (req, res) => {
    try {
      const { category } = req.params;
      
      if (!category) {
        return res.status(400).json({ message: "Category parameter is required" });
      }
      
      const expenses = await Expense.getByCategory(category);
      res.json(expenses);
    } catch (error) {
      res.status(500).json({ message: "Server error", error: error.message });
    }
  },

  // Get daily expense summary
  getDailySummary: async (req, res) => {
    try {
      const { date } = req.query;
      
      if (!date) {
        return res.status(400).json({ 
          message: "Date parameter is required (format: YYYY-MM-DD)" 
        });
      }
      
      const summary = await Expense.getDailySummary(date);
      res.json(summary);
    } catch (error) {
      res.status(500).json({ message: "Server error", error: error.message });
    }
  },

  // Get date range summary
  getDateRangeSummary: async (req, res) => {
    try {
      const { start_date, end_date } = req.query;
      
      if (!start_date || !end_date) {
        return res.status(400).json({ 
          message: "Both start_date and end_date are required" 
        });
      }
      
      const summary = await Expense.getDateRangeSummary(start_date, end_date);
      res.json(summary);
    } catch (error) {
      res.status(500).json({ message: "Server error", error: error.message });
    }
  },

  // Get weekly summary
  getWeeklySummary: async (req, res) => {
    try {
      const summary = await Expense.getWeeklySummary();
      res.json(summary);
    } catch (error) {
      res.status(500).json({ message: "Server error", error: error.message });
    }
  },

  // Get monthly summary
  getMonthlySummary: async (req, res) => {
    try {
      const summary = await Expense.getMonthlySummary();
      res.json(summary);
    } catch (error) {
      res.status(500).json({ message: "Server error", error: error.message });
    }
  },

  // Get expenses by payment method
  getExpensesByPaymentMethod: async (req, res) => {
    try {
      const { paymentMethod } = req.params;
      
      const validPaymentMethods = ["cash", "mobile_money", "bank_transfer", "other"];
      if (!validPaymentMethods.includes(paymentMethod)) {
        return res.status(400).json({ 
          message: "Invalid payment method. Must be: cash, mobile_money, bank_transfer, or other" 
        });
      }
      
      const expenses = await Expense.getByPaymentMethod(paymentMethod);
      res.json(expenses);
    } catch (error) {
      res.status(500).json({ message: "Server error", error: error.message });
    }
  },

  // Get total expenses for period
  getTotalExpenses: async (req, res) => {
    try {
      const { start_date, end_date } = req.query;
      
      if (!start_date || !end_date) {
        return res.status(400).json({ 
          message: "Both start_date and end_date are required" 
        });
      }
      
      const total = await Expense.getTotalExpenses(start_date, end_date);
      res.json({ total_expenses: total });
    } catch (error) {
      res.status(500).json({ message: "Server error", error: error.message });
    }
  },

  // Get expense categories
  getCategories: async (req, res) => {
    try {
      const categories = await Expense.getCategories();
      res.json(categories);
    } catch (error) {
      res.status(500).json({ message: "Server error", error: error.message });
    }
  },

  // Update expense
  updateExpense: async (req, res) => {
    try {
      const { id } = req.params;
      const { expense_category, description, amount, expense_date, payment_method, receipt_url, notes } = req.body;
      
      if (!id || isNaN(id) || id <= 0) {
        return res.status(400).json({ message: "Invalid expense ID" });
      }
      
      // Check if expense exists
      const existingExpense = await Expense.findById(id);
      if (!existingExpense) {
        return res.status(404).json({ message: "Expense not found" });
      }
      
      // Validate expense category if provided
      if (expense_category) {
        const validCategories = [
          "Rent", "Salaries", "Transport", "Utilities", "Supplies", 
          "Maintenance", "Marketing", "Insurance", "Taxes", "Other"
        ];
        if (!validCategories.includes(expense_category)) {
          return res.status(400).json({ 
            message: "Invalid expense category. Must be one of: " + validCategories.join(", ")
          });
        }
      }
      
      // Validate payment method if provided
      if (payment_method) {
        const validPaymentMethods = ["cash", "mobile_money", "bank_transfer", "other"];
        if (!validPaymentMethods.includes(payment_method)) {
          return res.status(400).json({ 
            message: "Invalid payment method. Must be: cash, mobile_money, bank_transfer, or other" 
          });
        }
      }
      
      const expenseData = {
        expense_category: expense_category || existingExpense.expense_category,
        description: description || existingExpense.description,
        amount: amount || existingExpense.amount,
        expense_date: expense_date || existingExpense.expense_date,
        payment_method: payment_method || existingExpense.payment_method,
        receipt_url: receipt_url !== undefined ? receipt_url : existingExpense.receipt_url,
        notes: notes !== undefined ? notes : existingExpense.notes
      };
      
      const result = await Expense.update(id, expenseData);
      
      if (result === 0) {
        return res.status(404).json({ message: "Expense not found" });
      }
      
      res.json({ 
        message: "Expense updated successfully",
        expense: { id: parseInt(id), ...expenseData }
      });
    } catch (error) {
      res.status(500).json({ message: "Server error", error: error.message });
    }
  },

  // Delete expense
  deleteExpense: async (req, res) => {
    try {
      const { id } = req.params;
      
      if (!id || isNaN(id) || id <= 0) {
        return res.status(400).json({ message: "Invalid expense ID" });
      }
      
      // Check if expense exists
      const existingExpense = await Expense.findById(id);
      if (!existingExpense) {
        return res.status(404).json({ message: "Expense not found" });
      }
      
      const result = await Expense.delete(id);
      
      if (result === 0) {
        return res.status(404).json({ message: "Expense not found" });
      }
      
      res.json({ message: "Expense deleted successfully" });
    } catch (error) {
      res.status(500).json({ message: "Server error", error: error.message });
    }
  }
};

module.exports = expenseController;
