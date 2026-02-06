import React, { useState, useEffect } from "react";
import { salesAPI, gasAPI, customerAPI, debtAPI } from "../services/api";
import { Package, ShoppingCart, Users, CreditCard, TrendingUp, AlertCircle } from "lucide-react";

const Dashboard = () => {
  const [stats, setStats] = useState({
    todaySales: 0,
    weeklySales: 0,
    outstandingDebts: 0,
    lowStockItems: 0,
    totalCustomers: 0,
    totalSales: 0
  });
  const [recentSales, setRecentSales] = useState([]);
  const [lowStockGases, setLowStockGases] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      // Load data from APIs
      const [salesRes, gasesRes, customersRes, debtsRes] = await Promise.all([
        salesAPI.getAll(),
        gasAPI.getAll(),
        customerAPI.getAll(),
        debtAPI.getAll()
      ]);

      const sales = salesRes.data || [];
      const gases = gasesRes.data || [];
      const customers = customersRes.data || [];
      const debts = debtsRes.data || [];

      // Calculate stats
      const today = new Date();
      const todaySales = sales.filter(sale => 
        new Date(sale.sale_date).toDateString() === today.toDateString()
      ).reduce((sum, sale) => sum + parseFloat(sale.total_amount || 0), 0);

      const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
      const weeklySales = sales.filter(sale => 
        new Date(sale.sale_date) >= weekAgo
      ).reduce((sum, sale) => sum + parseFloat(sale.total_amount || 0), 0);

      const outstandingDebts = debts.reduce((sum, debt) => 
        sum + parseFloat(debt.amount || 0), 0
      );

      const lowStockItems = gases.filter(gas => 
        (gas.current_stock || 0) < (gas.reorder_level || 5)
      ).length;

      const totalSales = sales.reduce((sum, sale) => 
        sum + parseFloat(sale.total_amount || 0), 0
      );

      setStats({
        todaySales,
        weeklySales,
        outstandingDebts,
        lowStockItems,
        totalCustomers: customers.length,
        totalSales
      });

      // Get recent sales (last 5)
      setRecentSales(sales.slice(0, 5));

      // Get low stock gases
      setLowStockGases(gases.filter(gas => 
        (gas.current_stock || 0) < (gas.reorder_level || 5)
      ).slice(0, 5));

    } catch (error) {
      console.error("Error loading dashboard data:", error);
    } finally {
      setLoading(false);
    }
  };

  const statCards = [
    {
      title: "Today's Sales",
      value: `KES ${stats.todaySales.toLocaleString()}`,
      icon: TrendingUp,
      color: "#10b981",
      bgColor: "#d1fae5"
    },
    {
      title: "Weekly Sales",
      value: `KES ${stats.weeklySales.toLocaleString()}`,
      icon: ShoppingCart,
      color: "#3b82f6",
      bgColor: "#dbeafe"
    },
    {
      title: "Outstanding Debts",
      value: `KES ${stats.outstandingDebts.toLocaleString()}`,
      icon: CreditCard,
      color: "#f59e0b",
      bgColor: "#fef3c7"
    },
    {
      title: "Low Stock Items",
      value: stats.lowStockItems,
      icon: AlertCircle,
      color: "#ef4444",
      bgColor: "#fee2e2"
    }
  ];

  if (loading) {
    return (
      <div style={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: "400px" }}>
        <div style={{ textAlign: "center" }}>
          <div style={{
            height: "40px",
            width: "40px",
            border: "4px solid #e5e7eb",
            borderTop: "4px solid #3b82f6",
            borderRadius: "50%",
            animation: "spin 1s linear infinite",
            margin: "0 auto 1rem"
          }}></div>
          <p style={{ color: "#6b7280" }}>Loading dashboard data...</p>
        </div>
      </div>
    );
  }

  return (
    <div>
        <h1 style={{ fontSize: "28px", fontWeight: "bold", color: "#1f2937", marginBottom: "8px" }}>
          Dashboard Overview
        </h1>
        <p style={{ color: "#6b7280", marginBottom: "32px" }}>
          Welcome back! Here's what's happening with your gas refilling business today.
        </p>
        
        {/* Stats Cards */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "24px", marginBottom: "32px" }}>
          {statCards.map((stat, index) => {
            const Icon = stat.icon;
            return (
              <div key={index} style={{
                backgroundColor: "white",
                padding: "24px",
                borderRadius: "12px",
                boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
                border: "1px solid #e5e7eb",
                position: "relative",
                overflow: "hidden"
              }}>
                <div style={{
                  position: "absolute",
                  top: "0",
                  right: "0",
                  width: "80px",
                  height: "80px",
                  backgroundColor: stat.bgColor,
                  borderRadius: "0 0 0 80px",
                  opacity: 0.1
                }}></div>
                <div style={{ position: "relative", zIndex: 1 }}>
                  <div style={{
                    width: "48px",
                    height: "48px",
                    backgroundColor: stat.bgColor,
                    borderRadius: "12px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    marginBottom: "16px"
                  }}>
                    <Icon style={{ width: "24px", height: "24px", color: stat.color }} />
                  </div>
                  <h3 style={{ fontSize: "14px", fontWeight: "500", color: "#6b7280", marginBottom: "8px" }}>
                    {stat.title}
                  </h3>
                  <p style={{ fontSize: "24px", fontWeight: "bold", color: "#1f2937" }}>
                    {stat.value}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Recent Activity */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(400px, 1fr))", gap: "24px" }}>
          {/* Recent Sales */}
          <div style={{
            backgroundColor: "white",
            borderRadius: "12px",
            boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
            border: "1px solid #e5e7eb",
            overflow: "hidden"
          }}>
            <div style={{ padding: "20px", borderBottom: "1px solid #e5e7eb" }}>
              <h3 style={{ fontSize: "18px", fontWeight: "600", color: "#1f2937", margin: 0 }}>
                Recent Sales
              </h3>
            </div>
            <div style={{ padding: "20px" }}>
              {recentSales.length === 0 ? (
                <p style={{ color: "#6b7280", textAlign: "center", padding: "20px 0" }}>
                  No recent sales
                </p>
              ) : (
                recentSales.map((sale, index) => (
                  <div key={index} style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "12px 0",
                    borderBottom: index < recentSales.length - 1 ? "1px solid #f3f4f6" : "none"
                  }}>
                    <div>
                      <p style={{ fontSize: "14px", fontWeight: "500", color: "#1f2937", margin: "0 0 4px 0" }}>
                        {sale.customer_name}
                      </p>
                      <p style={{ fontSize: "12px", color: "#6b7280", margin: 0 }}>
                        {sale.gas_name} • {sale.quantity} units
                      </p>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <p style={{ fontSize: "14px", fontWeight: "600", color: "#1f2937", margin: 0 }}>
                        KES {parseFloat(sale.total_amount || 0).toLocaleString()}
                      </p>
                      <p style={{ fontSize: "12px", color: "#6b7280", margin: 0 }}>
                        {new Date(sale.sale_date).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Low Stock Alert */}
          <div style={{
            backgroundColor: "white",
            borderRadius: "12px",
            boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
            border: "1px solid #e5e7eb",
            overflow: "hidden"
          }}>
            <div style={{ padding: "20px", borderBottom: "1px solid #e5e7eb" }}>
              <h3 style={{ fontSize: "18px", fontWeight: "600", color: "#1f2937", margin: 0 }}>
                Low Stock Alert
              </h3>
            </div>
            <div style={{ padding: "20px" }}>
              {lowStockGases.length === 0 ? (
                <p style={{ color: "#6b7280", textAlign: "center", padding: "20px 0" }}>
                  All gas types are well stocked
                </p>
              ) : (
                lowStockGases.map((gas, index) => (
                  <div key={index} style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "12px 0",
                    borderBottom: index < lowStockGases.length - 1 ? "1px solid #f3f4f6" : "none"
                  }}>
                    <div style={{ display: "flex", alignItems: "center" }}>
                      <Package style={{ width: "20px", height: "20px", color: "#ef4444", marginRight: "12px" }} />
                      <div>
                        <p style={{ fontSize: "14px", fontWeight: "500", color: "#1f2937", margin: "0 0 4px 0" }}>
                          {gas.gas_name}
                        </p>
                        <p style={{ fontSize: "12px", color: "#6b7280", margin: 0 }}>
                          Reorder at: {gas.reorder_level || 5}
                        </p>
                      </div>
                    </div>
                    <div style={{
                      padding: "4px 8px",
                      borderRadius: "4px",
                      backgroundColor: "#fee2e2",
                      color: "#dc2626",
                      fontSize: "12px",
                      fontWeight: "500"
                    }}>
                      {gas.current_stock || 0} left
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
    </div>
  );
};

export default Dashboard;
