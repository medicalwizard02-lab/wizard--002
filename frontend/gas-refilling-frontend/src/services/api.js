import axios from "axios";

const API_BASE_URL = "http://localhost:5000/api";

// Create axios instance
const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      window.location.href = "/login";
    }
    return Promise.reject(error);
  }
);

// Auth services
export const authAPI = {
  login: (credentials) => api.post("/auth/login", credentials),
  register: (userData) => api.post("/auth/register", userData),
};

// Gas services
export const gasAPI = {
  getAll: () => api.get("/gas"),
  getById: (id) => api.get(`/gas/${id}`),
  create: (data) => {
    const isFormData = typeof FormData !== "undefined" && data instanceof FormData;
    return api.post("/gas", data, isFormData ? { headers: { "Content-Type": "multipart/form-data" } } : undefined);
  },
  update: (id, data) => {
    const isFormData = typeof FormData !== "undefined" && data instanceof FormData;
    return api.put(`/gas/${id}`, data, isFormData ? { headers: { "Content-Type": "multipart/form-data" } } : undefined);
  },
  delete: (id) => api.delete(`/gas/${id}`),
  updateStock: (id, quantity) => api.patch(`/gas/${id}/stock`, { quantity }),
};

// Customer services
export const customerAPI = {
  getAll: () => api.get("/customers"),
  getById: (id) => api.get(`/customers/${id}`),
  create: (data) => api.post("/customers", data),
  update: (id, data) => api.put(`/customers/${id}`, data),
  updateDebt: (id, totalDebt) => api.patch(`/customers/${id}/debt`, { total_debt: totalDebt }),
  delete: (id, force = false) => api.delete(`/customers/${id}${force ? "?force_delete=true" : ""}`),
};

// Sales services
export const salesAPI = {
  getAll: () => api.get("/sales"),
  getById: (id) => api.get(`/sales/${id}`),
  create: (data) => api.post("/sales", data),
  updatePayment: (id, data) => api.patch(`/sales/${id}/payment`, data),
  delete: (id) => api.delete(`/sales/${id}`),
  getByDateRange: (startDate, endDate) => api.get(`/sales/range/dates?start_date=${startDate}&end_date=${endDate}`),
  getDailySummary: (date) => api.get(`/sales/summary/daily?date=${date}`),
  getByCustomer: (customerId) => api.get(`/sales/customer/${customerId}`),
};

// Debt services
export const debtAPI = {
  getAll: () => api.get("/debts"),
  getById: (id) => api.get(`/debts/${id}`),
  create: (data) => api.post("/debts", data),
  recordPayment: (id, data) => api.post(`/debts/${id}/payment`, data),
  delete: (id, force = false) => api.delete(`/debts/${id}${force ? "?force_delete=true" : ""}`),
  getByCustomer: (customerId) => api.get(`/debts/customer/${customerId}`),
  getByStatus: (status) => api.get(`/debts/status/${status}`),
  getSummary: () => api.get("/debts/summary/total"),
  getOverdue: () => api.get("/debts/overdue/list"),
};

// Refilling services
export const refillingAPI = {
  getAllSent: () => api.get("/refilling/sent"),
  getAllReceived: () => api.get("/refilling/received"),
  sendForRefilling: (data) => api.post("/refilling/send", data),
  receiveRefilled: (data) => api.post("/refilling/receive", data),
  deleteSent: (id, force = false) => api.delete(`/refilling/sent/${id}${force ? "?force_delete=true" : ""}`),
  deleteReceived: (id) => api.delete(`/refilling/received/${id}`),
  getPending: () => api.get("/refilling/pending"),
  getSummary: () => api.get("/refilling/summary"),
};

// Expense services
export const expenseAPI = {
  getAll: () => api.get("/expenses"),
  create: (data) => api.post("/expenses", data),
  getByDateRange: (startDate, endDate) => api.get(`/expenses/dates/range?start_date=${startDate}&end_date=${endDate}`),
  getDailySummary: (date) => api.get(`/expenses/summary/daily?date=${date}`),
  getMonthlySummary: () => api.get("/expenses/summary/monthly"),
  getCategories: () => api.get("/expenses/categories/list"),
};

export default api;
