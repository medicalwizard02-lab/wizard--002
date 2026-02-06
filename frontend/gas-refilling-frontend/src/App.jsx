import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import GasManagement from "./pages/GasManagement";
import Sales from "./pages/Sales";
import Customers from "./pages/Customers";
import Debts from "./pages/Debts";
import Refilling from "./pages/Refilling";
import Expenses from "./pages/Expenses";
import DashboardLayout from "./components/DashboardLayout";

function App() {
  const { isAuthenticated } = useAuth();

  if (!isAuthenticated) {
    return <Login />;
  }

  return (
    <DashboardLayout>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/login" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/gases" element={<GasManagement />} />
        <Route path="/sales" element={<Sales />} />
        <Route path="/customers" element={<Customers />} />
        <Route path="/debts" element={<Debts />} />
        <Route path="/refilling" element={<Refilling />} />
        <Route path="/expenses" element={<Expenses />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </DashboardLayout>
  );
}

export default App;
