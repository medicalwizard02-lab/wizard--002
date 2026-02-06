const db = require("./config/database");

const sampleGasTypes = [
  {
    gas_name: "6kg Cooking Gas",
    price_per_kg: 250.00,
    weight_kg: 6.0,
    current_stock: 25,
    description: "Standard 6kg LPG cooking gas cylinder for domestic use"
  },
  {
    gas_name: "13kg Cooking Gas",
    price_per_kg: 215.00,
    weight_kg: 13.0,
    current_stock: 15,
    description: "Large 13kg LPG cooking gas cylinder for families"
  },
  {
    gas_name: "50kg Industrial Gas",
    price_per_kg: 170.00,
    weight_kg: 50.0,
    current_stock: 8,
    description: "Heavy-duty 50kg LPG cylinder for industrial and commercial use"
  },
  {
    gas_name: "3kg Small Gas",
    price_per_kg: 267.00,
    weight_kg: 3.0,
    current_stock: 30,
    description: "Compact 3kg LPG cylinder for small households and students"
  },
  {
    gas_name: "25kg Commercial Gas",
    price_per_kg: 180.00,
    weight_kg: 25.0,
    current_stock: 12,
    description: "Medium 25kg LPG cylinder for restaurants and small businesses"
  }
];

async function populateGasTypes() {
  try {
    console.log("Populating gas types...");
    
    for (const gas of sampleGasTypes) {
      const [result] = await db.execute(
        "INSERT INTO gas_types (gas_name, price_per_kg, weight_kg, current_stock, description) VALUES (?, ?, ?, ?, ?)",
        [gas.gas_name, gas.price_per_kg, gas.weight_kg, gas.current_stock, gas.description]
      );
      console.log(`✅ Added: ${gas.gas_name} (ID: ${result.insertId})`);
    }
    
    console.log("🎉 All gas types added successfully!");
    process.exit(0);
  } catch (error) {
    console.error("❌ Error:", error.message);
    process.exit(1);
  }
}

populateGasTypes();
