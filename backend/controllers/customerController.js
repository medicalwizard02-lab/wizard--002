const Customer = require("../models/Customer");
const db = require("../config/database");

const customerController = {
  // Validation helper
  validateCustomerData: (data, isUpdate = false) => {
    const errors = [];
    
    // Required fields validation
    if (!data.customer_name || data.customer_name.trim().length < 2) {
      errors.push("Customer name is required and must be at least 2 characters");
    }
    
    if (!data.phone || data.phone.trim().length < 10) {
      errors.push("Phone number is required and must be at least 10 digits");
    }
    
    // Email format validation
    if (data.email && data.email.trim()) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(data.email)) {
        errors.push("Invalid email format");
      }
    }
    
    // Phone format validation (Kenya phone numbers)
    if (data.phone) {
      const phoneRegex = /^(07|01|\+2547|\+2541)[0-9]{8}$/;
      if (!phoneRegex.test(data.phone.replace(/\s/g, ""))) {
        errors.push("Invalid phone number format. Use format: 07XXXXXXXX or 01XXXXXXXX");
      }
    }
    
    // Name validation (letters, spaces, hyphens only)
    if (data.customer_name) {
      const nameRegex = /^[a-zA-Z\s\-]+$/;
      if (!nameRegex.test(data.customer_name.trim())) {
        errors.push("Customer name should only contain letters, spaces, and hyphens");
      }
    }
    
    return errors;
  },

  // Check for duplicate customer
  checkDuplicate: async (customerData, excludeId = null) => {
    const { customer_name, phone, email } = customerData;
    
    // Check duplicate by phone
    if (phone) {
      const [existingPhone] = await db.execute(
        "SELECT customer_id FROM customers WHERE phone = ? AND customer_id != ? AND is_active = 1",
        [phone, excludeId || 0]
      );
      if (existingPhone.length > 0) {
        return "A customer with this phone number already exists";
      }
    }
    
    // Check duplicate by email
    if (email && email.trim()) {
      const [existingEmail] = await db.execute(
        "SELECT customer_id FROM customers WHERE email = ? AND customer_id != ? AND is_active = 1",
        [email, excludeId || 0]
      );
      if (existingEmail.length > 0) {
        return "A customer with this email already exists";
      }
    }
    
    // Check duplicate by name (same name + phone combination)
    if (customer_name && phone) {
      const [existingName] = await db.execute(
        "SELECT customer_id FROM customers WHERE customer_name = ? AND phone = ? AND customer_id != ? AND is_active = 1",
        [customer_name.trim(), phone, excludeId || 0]
      );
      if (existingName.length > 0) {
        return "A customer with this name and phone number already exists";
      }
    }
    
    return null;
  },

  // Get customer dependencies (sales, debts, etc.)
  getCustomerDependencies: async (id) => {
    const dependencies = {
      sales: 0,
      debts: 0
    };
    
    // Check sales
    const [salesResult] = await db.execute(
      "SELECT COUNT(*) as count FROM sales WHERE customer_id = ?",
      [id]
    );
    dependencies.sales = salesResult[0].count;
    
    // Check debts
    const [debtsResult] = await db.execute(
      "SELECT COUNT(*) as count FROM debts WHERE customer_id = ?",
      [id]
    );
    dependencies.debts = debtsResult[0].count;
    
    return dependencies;
  },

  // Get all customers
  getAllCustomers: async (req, res) => {
    try {
      const customers = await Customer.getAll();
      res.json(customers);
    } catch (error) {
      res.status(500).json({ message: "Server error", error: error.message });
    }
  },

  // Get customer by ID
  getCustomerById: async (req, res) => {
    try {
      const { id } = req.params;
      
      // Validate ID
      if (!id || isNaN(id) || id <= 0) {
        return res.status(400).json({ message: "Invalid customer ID" });
      }
      
      const customer = await Customer.findById(id);
      
      if (!customer) {
        return res.status(404).json({ message: "Customer not found" });
      }
      
      res.json(customer);
    } catch (error) {
      res.status(500).json({ message: "Server error", error: error.message });
    }
  },

  // Create new customer
  createCustomer: async (req, res) => {
    try {
      const { customer_name, phone, email, address } = req.body;
      
      // Validate input data
      const validationErrors = customerController.validateCustomerData({ customer_name, phone, email, address });
      if (validationErrors.length > 0) {
        return res.status(400).json({ 
          message: "Validation failed", 
          errors: validationErrors 
        });
      }
      
      // Check for duplicates
      const duplicateError = await customerController.checkDuplicate({ customer_name, phone, email });
      if (duplicateError) {
        return res.status(409).json({ message: duplicateError });
      }
      
      const customerData = {
        customer_name: customer_name.trim(),
        phone: phone.replace(/\s/g, ""), // Remove spaces from phone
        email: email ? email.trim().toLowerCase() : null,
        address: address ? address.trim() : null
      };
      
      const customerId = await Customer.create(customerData);
      res.status(201).json({ 
        message: "Customer created successfully", 
        customerId,
        customer: { id: customerId, ...customerData }
      });
    } catch (error) {
      res.status(500).json({ message: "Server error", error: error.message });
    }
  },

  // Update customer
  updateCustomer: async (req, res) => {
    try {
      const { id } = req.params;
      const { customer_name, phone, email, address } = req.body;
      
      // Validate ID
      if (!id || isNaN(id) || id <= 0) {
        return res.status(400).json({ message: "Invalid customer ID" });
      }
      
      // Check if customer exists
      const existingCustomer = await Customer.findById(id);
      if (!existingCustomer) {
        return res.status(404).json({ message: "Customer not found" });
      }
      
      // Validate input data
      const validationErrors = customerController.validateCustomerData({ customer_name, phone, email, address }, true);
      if (validationErrors.length > 0) {
        return res.status(400).json({ 
          message: "Validation failed", 
          errors: validationErrors 
        });
      }
      
      // Check for duplicates (excluding current customer)
      const duplicateError = await customerController.checkDuplicate({ customer_name, phone, email }, id);
      if (duplicateError) {
        return res.status(409).json({ message: duplicateError });
      }
      
      const customerData = {
        customer_name: customer_name ? customer_name.trim() : existingCustomer.customer_name,
        phone: phone ? phone.replace(/\s/g, "") : existingCustomer.phone,
        email: email ? email.trim().toLowerCase() : existingCustomer.email,
        address: address !== undefined ? (address ? address.trim() : null) : existingCustomer.address
      };
      
      const result = await Customer.update(id, customerData);
      
      if (result === 0) {
        return res.status(404).json({ message: "Customer not found" });
      }
      
      res.json({ 
        message: "Customer updated successfully",
        customer: { id: parseInt(id), ...customerData }
      });
    } catch (error) {
      res.status(500).json({ message: "Server error", error: error.message });
    }
  },

  // Manually set customer's total debt
  updateCustomerDebt: async (req, res) => {
    try {
      const { id } = req.params;
      const { total_debt } = req.body;

      if (!id || isNaN(id) || id <= 0) {
        return res.status(400).json({ message: "Invalid customer ID" });
      }

      const parsedDebt = Number(total_debt);
      if (!Number.isFinite(parsedDebt) || parsedDebt < 0) {
        return res.status(400).json({ message: "Invalid total_debt value" });
      }

      const existingCustomer = await Customer.findById(id);
      if (!existingCustomer) {
        return res.status(404).json({ message: "Customer not found" });
      }

      const result = await Customer.setTotalDebt(id, parsedDebt);
      if (result === 0) {
        return res.status(404).json({ message: "Customer not found" });
      }

      res.json({
        message: "Customer debt updated successfully",
        customer: { ...existingCustomer, total_debt: parsedDebt }
      });
    } catch (error) {
      res.status(500).json({ message: "Server error", error: error.message });
    }
  },

  // Delete customer (with warning and force option)
  deleteCustomer: async (req, res) => {
    try {
      const { id } = req.params;
      const { force_delete } = req.query; // Check for force_delete parameter
      
      // Validate ID
      if (!id || isNaN(id) || id <= 0) {
        return res.status(400).json({ message: "Invalid customer ID" });
      }
      
      // Check if customer exists
      const existingCustomer = await Customer.findById(id);
      if (!existingCustomer) {
        return res.status(404).json({ message: "Customer not found" });
      }
      
      // Get customer dependencies
      const dependencies = await customerController.getCustomerDependencies(id);
      const hasDependencies = dependencies.sales > 0 || dependencies.debts > 0;
      
      if (hasDependencies && !force_delete) {
        // Return warning with dependency details
        const warningMessage = {
          message: "Customer has associated records and cannot be deleted directly",
          warning: "This action will affect multiple tables and data integrity",
          customer: existingCustomer,
          dependencies: dependencies,
          impact: {
            sales: dependencies.sales > 0 ? dependencies.sales + " sales record(s) will be affected" : null,
            debts: dependencies.debts > 0 ? dependencies.debts + " debt record(s) will be affected" : null
          },
          instructions: {
            safe_delete: "To safely delete, first resolve all associated records",
            force_delete: "To force delete, add ?force_delete=true to the URL",
            alternative: "Consider deactivating the customer instead"
          }
        };
        
        return res.status(423).json(warningMessage); // 423 Locked - resource is locked
      }
      
      if (force_delete) {
        // Log the force delete for audit purposes
        const userId = req.user ? req.user.id : "unknown";
        console.log("FORCE DELETE: Customer ID " + id + " (" + existingCustomer.customer_name + ") deleted by user " + userId);
        
        // Additional safety: Ask for confirmation in production
        if (process.env.NODE_ENV === "production") {
          return res.status(403).json({ 
            message: "Force delete is disabled in production environment",
            reason: "For data safety, force delete requires manual database intervention in production"
          });
        }
      }
      
      const result = await Customer.delete(id);
      
      if (result === 0) {
        return res.status(404).json({ message: "Customer not found" });
      }
      
      res.json({ 
        message: force_delete ? "Customer force deleted successfully" : "Customer deleted successfully",
        customer: existingCustomer,
        force_delete: force_delete || false,
        affected_records: hasDependencies ? dependencies : null
      });
    } catch (error) {
      res.status(500).json({ message: "Server error", error: error.message });
    }
  }
};

module.exports = customerController;
