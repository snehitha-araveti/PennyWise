
import axios from "axios";

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api"
});

// ---------- Auth token handling ----------
const TOKEN_KEY = "pennywise_token";

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (token) => localStorage.setItem(TOKEN_KEY, token);
export const clearToken = () => localStorage.removeItem(TOKEN_KEY);

// Attach the logged-in user's token to every request.
api.interceptors.request.use((config) => {
    const token = getToken();
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

// If the session expires, log out everywhere in the app.
api.interceptors.response.use(
    (response) => response,
    (error) => {
        const isAuthCall = error.config?.url?.startsWith("/auth/");
        if (error.response?.status === 401 && !isAuthCall) {
            clearToken();
            window.dispatchEvent(new Event("pennywise:logout"));
        }
        return Promise.reject(error);
    }
);

// ---------- Auth ----------
export const registerUser = async (data) => {
    const response = await api.post("/auth/register", data);
    return response.data;
};

export const loginUser = async (data) => {
    const response = await api.post("/auth/login", data);
    return response.data;
};

export const getMe = async () => {
    const response = await api.get("/auth/me");
    return response.data;
};

// Get all transactions for a selected month
export const getTransactions = (month) =>
    api.get(`/transactions?month=${month}`);

// Add a new transaction
export const createTransaction = (data) =>
    api.post("/transactions", data);

// Update an existing transaction
export const updateTransaction = (id, data) =>
    api.put(`/transactions/${id}`, data);

// Delete a transaction
export const deleteTransaction = (id) =>
    api.delete(`/transactions/${id}`);

// Get monthly income, expenses, and net cash flow
export const getSummary = (month) =>
    api.get(`/transactions/summary?month=${month}`);


export const getBudgets = async (month) => {
    const response = await api.get("/budgets", {
        params: { month }
    });
    return response.data;
};

export const saveBudget = async (budget) => {
    const response = await api.post("/budgets", budget);
    return response.data;
};

export const deleteBudget = async (id) => {
    const response = await api.delete(`/budgets/${id}`);
    return response.data;
};

export const getSavingsGoals = async () => {
    const response = await api.get("/savings-goals");
    return response.data;
};

export const createSavingsGoal = async (goal) => {
    const response = await api.post("/savings-goals", goal);
    return response.data;
};

export const updateSavingsGoal = async (id, goal) => {
    const response = await api.put(`/savings-goals/${id}`, goal);
    return response.data;
};

export const deleteSavingsGoal = async (id) => {
    const response = await api.delete(`/savings-goals/${id}`);
    return response.data;
};


export const getRecurringPayments = async () => {
  const response = await api.get("/recurring-payments");
  return response.data;
};

export const createRecurringPayment = async (payment) => {
  const response = await api.post("/recurring-payments", payment);
  return response.data;
};

export const updateRecurringPayment = async (id, payment) => {
  const response = await api.put(
    `/recurring-payments/${id}`,
    payment
  );
  return response.data;
};

export const markRecurringPaymentPaid = async (id) => {
  const response = await api.patch(
    `/recurring-payments/${id}/pay`
  );
  return response.data;
};

export const deleteRecurringPayment = async (id) => {
  const response = await api.delete(
    `/recurring-payments/${id}`
  );
  return response.data;
};

export default api;
