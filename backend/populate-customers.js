const db = require("./config/database");

const sampleCustomers = [
  {
    customer_name: "John Doe",
    phone: "0712345678",
    email: "john.doe@email.com",
    address: "123 Main Street, Nairobi"
  },
  {
    customer_name: "Mary Smith",
    phone: "0723456789",
    email: "mary.smith@email.com",
    address: "456 Oak Avenue, Mombasa"
  },
  {
    customer_name: "James Wilson",
    phone: "0734567890",
    email: "james.wilson@email.com",
    address: "789 Pine Road, Kisumu"
  },
  {
    customer_name: "Sarah Johnson",
    phone: "0745678901",
    email: "sarah.j@email.com",
    address: "321 Elm Street, Nakuru"
  },
  {
    customer_name: "Michael Brown",
    phone: "0756789012",
    email: "michael.brown@email.com",
    address: "654 Maple Drive, Eldoret"
  },
  {
    customer_name: "Emily Davis",
    phone: "0767890123",
    email: "emily.davis@email.com",
    address: "987 Cedar Lane, Thika"
  },
  {
    customer_name: "David Miller",
    phone: "0778901234",
    email: "david.miller@email.com",
    address: "147 Birch Boulevard, Kajiado"
  }
];

async function populateCustomers() {
  try {
    console.log("Populating customers...");
    
    for (const customer of sampleCustomers) {
      const [result] = await db.execute(
        "INSERT INTO customers (customer_name, phone, email, address) VALUES (?, ?, ?, ?)",
        [customer.customer_name, customer.phone, customer.email, customer.address]
      );
      console.log(`✅ Added: ${customer.customer_name} (ID: ${result.insertId})`);
    }
    
    console.log("🎉 All customers added successfully!");
    process.exit(0);
  } catch (error) {
    console.error("❌ Error:", error.message);
    process.exit(1);
  }
}

populateCustomers();
