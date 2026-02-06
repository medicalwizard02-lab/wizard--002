import React, { useState } from "react";
import { Outlet, Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  Package,
  ShoppingCart,
  Users,
  CreditCard,
  RefreshCw,
  DollarSign,
  Menu,
  X,
  LogOut,
  Home,
  User
} from "lucide-react";

const DashboardLayout = ({ children }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const menuItems = [
    { name: "Dashboard", href: "/dashboard", icon: Home },
    { name: "Gas Management", href: "/gases", icon: Package },
    { name: "Sales", href: "/sales", icon: ShoppingCart },
    { name: "Customers", href: "/customers", icon: Users },
    { name: "Debts", href: "/debts", icon: CreditCard },
    { name: "Refilling", href: "/refilling", icon: RefreshCw },
    { name: "Expenses", href: "/expenses", icon: DollarSign },
  ];

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="flex">
        {/* Sidebar */}
        <div
          className={`fixed inset-y-0 left-0 z-50 w-64 bg-slate-800 shadow-xl transition-transform duration-300 ease-out overflow-y-auto ${sidebarOpen ? "translate-x-0" : "-translate-x-full"} md:translate-x-0`}
        >
          <div className="px-5 py-5 border-b border-slate-700 flex items-center justify-between">
            <div className="flex items-center">
              <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center mr-3">
                <Package className="text-white w-5 h-5" />
              </div>
              <span className="text-white text-lg font-bold">Gas Refilling</span>
            </div>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="md:hidden text-slate-200 hover:text-white"
              aria-label="Close"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          <nav className="py-5">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.href;
              return (
                <Link
                  key={item.name}
                  to={item.href}
                  onClick={() => setSidebarOpen(false)}
                  className={`flex items-center px-5 py-3 transition-colors border-l-4 ${
                    isActive
                      ? "text-white bg-slate-700 border-blue-500"
                      : "text-slate-300 hover:text-white hover:bg-slate-700/60 border-transparent"
                  }`}
                  style={{ textDecoration: "none" }}
                >
                  <Icon className="w-5 h-5 mr-3" />
                  {item.name}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Mobile Overlay */}
        {sidebarOpen && (
          <div
            className="fixed inset-0 bg-black/50 z-40 md:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        {/* Main Content */}
        <div className="flex-1 md:ml-64">
          {/* Header */}
          <header className="bg-white border-b border-gray-200 px-4 md:px-5 h-16 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="md:hidden bg-transparent border-none text-gray-600"
              aria-label="Open menu"
            >
              <Menu className="w-6 h-6" />
            </button>

            <div className="hidden md:block" />

            <div className="flex items-center gap-4">
              <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                <User className="w-4 h-4 text-blue-500" />
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="bg-transparent border-none text-gray-600 hover:text-gray-900"
                aria-label="Logout"
              >
                <LogOut className="w-5 h-5" />
              </button>
            </div>
          </header>

          {/* Page Content */}
          <main className="p-4 md:p-6">
            {children || <Outlet />}
          </main>
        </div>
      </div>
    </div>
  );
};

export default DashboardLayout;
