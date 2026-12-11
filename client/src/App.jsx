
import { useEffect, useState } from "react";
import SavingsGoals from "./SavingsGoals";
import BillsSubscriptions from "./BillsSubscriptions";
import {
  Wallet,
  TrendingUp,
  TrendingDown,
  ReceiptText,
  Plus,
  Pencil,
  Trash2,
  RefreshCw,
  X,
  Search,
  Download,
  Target,
  Receipt,
  LogOut
} from "lucide-react";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";

import {
  getTransactions,
  createTransaction,
  updateTransaction,
  deleteTransaction,
  getSummary,
} from "./api";

import Budgets from "./Budgets";
import "./index.css";

const today = () => {
  const date = new Date();

  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(
    2,
    "0"
  )}-${String(date.getDate()).padStart(2, "0")}`;
};

const currentMonth = () => today().slice(0, 7);

const emptyForm = () => ({
  amount: "",
  type: "expense",
  category: "Food",
  date: today(),
  paymentMethod: "UPI",
  note: "",
});

const money = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(value || 0);

const categories = {
  expense: [
    "Food",
    "Travel",
    "Shopping",
    "Bills",
    "Education",
    "Health",
    "Entertainment",
    "Other",
  ],
  income: ["Salary", "Freelance", "Business", "Investment", "Gift", "Other"],
};

const COLORS = [
  "#7667ef",
  "#f59e0b",
  "#10b981",
  "#ef6480",
  "#38bdf8",
  "#a78bfa",
  "#fb923c",
  "#94a3b8",
];

function App({ user, onLogout }) {
  const [activePage, setActivePage] = useState("dashboard");
  const [month, setMonth] = useState(currentMonth());

  const [transactions, setTransactions] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [sortBy, setSortBy] = useState("date-desc");

  const [summary, setSummary] = useState({
    income: 0,
    expenses: 0,
    transactionCount: 0,
    netCashFlow: 0,
  });

  const [form, setForm] = useState(emptyForm());
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function loadDashboard(selectedMonth = month) {
    setLoading(true);
    setError("");

    try {
      const [transactionResponse, summaryResponse] = await Promise.all([
        getTransactions(selectedMonth),
        getSummary(selectedMonth),
      ]);

      setTransactions(transactionResponse.data);
      setSummary(summaryResponse.data);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Could not load your data. Check that the backend and MongoDB are running."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
  if (activePage === "dashboard") {
    loadDashboard(month);
  }
}, [activePage, month]);

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
      ...(name === "type"
        ? {
            category: value === "income" ? "Salary" : "Food",
          }
        : {}),
    }));
  }

  function resetForm() {
    setForm(emptyForm());
    setEditingId(null);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setMessage("");

    if (!form.amount || Number(form.amount) <= 0) {
      setError("Enter an amount greater than zero.");
      return;
    }

    if (!form.category.trim() || !form.date || !form.paymentMethod) {
      setError("Please complete all required fields.");
      return;
    }

    const payload = {
      ...form,
      amount: Number(form.amount),
      category: form.category.trim(),
      date: form.date,
      note: form.note.trim(),
    };

    setSaving(true);

    try {
      if (editingId) {
        await updateTransaction(editingId, payload);
        setMessage("Transaction updated successfully.");
      } else {
        await createTransaction(payload);
        setMessage("Transaction added successfully.");
      }

      resetForm();

      // Reload transaction data after every create or update.
      await loadDashboard(month);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to save the transaction. Please check your entries."
      );
    } finally {
      setSaving(false);
    }
  }

  function handleEdit(transaction) {
    setEditingId(transaction._id);

    setForm({
      amount: String(transaction.amount),
      type: transaction.type,
      category: transaction.category,
      date: String(transaction.date).slice(0, 10),
      paymentMethod: transaction.paymentMethod,
      note: transaction.note || "",
    });

    setError("");
    setMessage("");

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleDelete(id) {
    if (!window.confirm("Delete this transaction permanently?")) return;

    setError("");
    setMessage("");

    try {
      await deleteTransaction(id);

      setMessage("Transaction deleted successfully.");

      if (editingId === id) {
        resetForm();
      }

      // Reload transaction data after deletion.
      await loadDashboard(month);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to delete this transaction."
      );
    }
  }

  const categoryData = Object.values(
    transactions
      .filter((transaction) => transaction.type === "expense")
      .reduce((result, transaction) => {
        const category = transaction.category || "Other";

        result[category] ??= {
          name: category,
          value: 0,
        };

        result[category].value += Number(transaction.amount);

        return result;
      }, {})
  );

  const chartData = [
    { name: "Income", amount: summary.income },
    { name: "Expenses", amount: summary.expenses },
  ];

  const filteredTransactions = transactions
    .filter((transaction) => {
      const query = searchTerm.trim().toLowerCase();

      const matchesSearch =
        (transaction.category || "").toLowerCase().includes(query) ||
        (transaction.note || "").toLowerCase().includes(query) ||
        (transaction.paymentMethod || "").toLowerCase().includes(query);

      const matchesType =
        typeFilter === "all" || transaction.type === typeFilter;

      return matchesSearch && matchesType;
    })
    .sort((a, b) => {
      if (sortBy === "date-desc") {
        return new Date(b.date) - new Date(a.date);
      }

      if (sortBy === "date-asc") {
        return new Date(a.date) - new Date(b.date);
      }

      if (sortBy === "amount-desc") {
        return Number(b.amount) - Number(a.amount);
      }

      if (sortBy === "amount-asc") {
        return Number(a.amount) - Number(b.amount);
      }

      return 0;
    });

  function exportCSV() {
    const headers = [
      "Date",
      "Type",
      "Category",
      "Amount",
      "Payment Method",
      "Note",
    ];

    const escapeCSV = (value) =>
      `"${String(value ?? "").replace(/"/g, '""')}"`;

    const rows = filteredTransactions.map((transaction) => [
      String(transaction.date).slice(0, 10),
      transaction.type,
      transaction.category,
      transaction.amount,
      transaction.paymentMethod,
      transaction.note || "",
    ]);

    const csv = [headers, ...rows]
      .map((row) => row.map(escapeCSV).join(","))
      .join("\r\n");

    const blob = new Blob(["\uFEFF", csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `pennywise-${month}.csv`;

    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);
  }

  function navigateTo(page) {
    setActivePage(page);
    setError("");
    setMessage("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">
            <Wallet size={23} />
          </div>

          <div>
            <h1>PennyWise</h1>
            <p>Personal finance</p>
          </div>
        </div>

        <div className="sidebar-label">WORKSPACE</div>

        <div
          className={`nav-item ${
            activePage === "dashboard" ? "active" : ""
          }`}
          role="button"
          tabIndex={0}
          onClick={() => navigateTo("dashboard")}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              navigateTo("dashboard");
            }
          }}
        >
          <Wallet size={18} />
          <span>Dashboard</span>
        </div>

        <div
          className={`nav-item ${
            activePage === "budgets" ? "active" : ""
          }`}
          role="button"
          tabIndex={0}
          onClick={() => navigateTo("budgets")}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              navigateTo("budgets");
            }
          }}
        >
          <ReceiptText size={18} />
          <span>Budgets</span>
        </div>

        
<div
  className={`nav-item ${
    activePage === "savings" ? "active" : ""
  }`}
  role="button"
  tabIndex={0}
  onClick={() => navigateTo("savings")}
  onKeyDown={(event) => {
    if (event.key === "Enter" || event.key === " ") {
      navigateTo("savings");
    }
  }}
>
  <Target size={18} />
  <span>Savings Goals</span>
</div>

<div
  className={`nav-item ${
    activePage === "bills" ? "active" : ""
  }`}
  role="button"
  tabIndex={0}
  onClick={() => navigateTo("bills")}
  onKeyDown={(event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      navigateTo("bills");
    }
  }}
>
  <Receipt size={18} />
  <span>Bills &amp; Subscriptions</span>
</div>


        <div
          className="nav-item logout-item"
          role="button"
          tabIndex={0}
          onClick={onLogout}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              onLogout();
            }
          }}
        >
          <LogOut size={18} />
          <span>Log out</span>
        </div>

        <div className="sidebar-bottom">
          <div className="profile-avatar">
            {(user?.name || "P").trim().charAt(0).toUpperCase()}
          </div>

          <div className="profile-text">
            <strong>{user?.name || "Personal Account"}</strong>
            <p>{user?.email || "Expense overview"}</p>
          </div>
        </div>
      </aside>

      <main className="main-content">
        {/* DASHBOARD PAGE */}
        {activePage === "dashboard" && (
          <>
            <header className="topbar">
              <div>
                <p className="eyebrow">YOUR MONEY, IN CONTROL</p>
                <h2>Dashboard</h2>
                <p className="subtitle">
                  Track your spending. Make smarter decisions.
                </p>
              </div>

              <div className="month-picker">
                <label htmlFor="month">
                  <span>Viewing month</span>
                  <input
                    id="month"
                    type="month"
                    value={month}
                    onChange={(event) => setMonth(event.target.value)}
                  />
                </label>

                <button
                  className="icon-button"
                  type="button"
                  onClick={() => loadDashboard(month)}
                  title="Refresh dashboard"
                  aria-label="Refresh dashboard"
                >
                  <RefreshCw size={17} />
                </button>
              </div>
            </header>

            {error && <div className="notice error-notice">{error}</div>}
            {message && (
              <div className="notice success-notice">{message}</div>
            )}

            <section className="summary-grid">
              <div className="summary-card">
                <div className="summary-top">
                  <span>Total income</span>
                  <div className="summary-icon income-icon">
                    <TrendingUp size={19} />
                  </div>
                </div>

                <h3>{money(summary.income)}</h3>
                <p className="card-foot">Money received this month</p>
              </div>

              <div className="summary-card">
                <div className="summary-top">
                  <span>Total expenses</span>
                  <div className="summary-icon expense-icon">
                    <TrendingDown size={19} />
                  </div>
                </div>

                <h3>{money(summary.expenses)}</h3>
                <p className="card-foot">Money spent this month</p>
              </div>

              <div className="summary-card">
                <div className="summary-top">
                  <span>Net cash flow</span>
                  <div className="summary-icon balance-icon">
                    <Wallet size={19} />
                  </div>
                </div>

                <h3
                  className={
                    summary.netCashFlow < 0 ? "negative-value" : ""
                  }
                >
                  {money(summary.netCashFlow)}
                </h3>

                <p className="card-foot">Income minus expenses</p>
              </div>

              <div className="summary-card">
                <div className="summary-top">
                  <span>Transactions</span>
                  <div className="summary-icon count-icon">
                    <ReceiptText size={19} />
                  </div>
                </div>

                <h3>{summary.transactionCount}</h3>
                <p className="card-foot">Recorded this month</p>
              </div>
            </section>

            <section className="charts-grid">
              <div className="panel">
                <div className="panel-heading">
                  <div>
                    <h3>Income vs expenses</h3>
                    <p>Monthly cash flow comparison</p>
                  </div>
                </div>

                <div className="chart-container">
                  {loading ? (
                    <div className="empty-state">Loading chart...</div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData} barSize={46}>
                        <CartesianGrid
                          strokeDasharray="3 3"
                          vertical={false}
                          stroke="#e9eaf2"
                        />
                        <XAxis
                          dataKey="name"
                          axisLine={false}
                          tickLine={false}
                        />
                        <YAxis
                          axisLine={false}
                          tickLine={false}
                          width={70}
                          tickFormatter={(value) => `₹${value}`}
                        />
                        <Tooltip formatter={(value) => money(value)} />
                        <Bar
                          dataKey="amount"
                          name="Amount"
                          radius={[7, 7, 0, 0]}
                        >
                          {chartData.map((entry) => (
                            <Cell
                              key={entry.name}
                              fill={
                                entry.name === "Income"
                                  ? "#10b981"
                                  : "#7667ef"
                              }
                            />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </div>

              <div className="panel">
                <div className="panel-heading">
                  <div>
                    <h3>Spending breakdown</h3>
                    <p>Expenses by category</p>
                  </div>
                </div>

                <div className="chart-container">
                  {loading ? (
                    <div className="empty-state">Loading chart...</div>
                  ) : categoryData.length === 0 ? (
                    <div className="empty-state">
                      <div className="empty-icon">
                        <ReceiptText size={25} />
                      </div>
                      <strong>No expenses yet</strong>
                      <span>
                        Add an expense to see your breakdown.
                      </span>
                    </div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={categoryData}
                          dataKey="value"
                          nameKey="name"
                          innerRadius={58}
                          outerRadius={88}
                          paddingAngle={3}
                        >
                          {categoryData.map((entry, index) => (
                            <Cell
                              key={entry.name}
                              fill={COLORS[index % COLORS.length]}
                            />
                          ))}
                        </Pie>

                        <Tooltip formatter={(value) => money(value)} />
                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </div>
            </section>

            <section className="lower-grid">
              <div className="panel transaction-panel">
                <div className="panel-heading transaction-heading">
                  <div>
                    <h3>Recent transactions</h3>
                    <p>Your recorded income and expenses</p>
                  </div>

                  <span className="count-pill">
                    {filteredTransactions.length} of {transactions.length}{" "}
                    records
                  </span>
                </div>

                <div className="transaction-tools">
                  <div className="search-box">
                    <Search size={19} />

                    <input
                      type="search"
                      placeholder="Search category, note, payment..."
                      value={searchTerm}
                      onChange={(event) =>
                        setSearchTerm(event.target.value)
                      }
                      aria-label="Search transactions"
                    />
                  </div>

                  <select
                    value={typeFilter}
                    onChange={(event) =>
                      setTypeFilter(event.target.value)
                    }
                    aria-label="Filter transaction type"
                  >
                    <option value="all">All types</option>
                    <option value="income">Income</option>
                    <option value="expense">Expenses</option>
                  </select>

                  <select
                    value={sortBy}
                    onChange={(event) => setSortBy(event.target.value)}
                    aria-label="Sort transactions"
                  >
                    <option value="date-desc">Newest first</option>
                    <option value="date-asc">Oldest first</option>
                    <option value="amount-desc">
                      Amount: high to low
                    </option>
                    <option value="amount-asc">
                      Amount: low to high
                    </option>
                  </select>

                  <button
                    className="export-button"
                    onClick={exportCSV}
                    type="button"
                  >
                    <Download size={17} />
                    Export CSV
                  </button>
                </div>

                {loading ? (
                  <div className="empty-state">
                    Loading transactions...
                  </div>
                ) : filteredTransactions.length === 0 ? (
                  <div className="empty-state">
                    <div className="empty-icon">
                      <ReceiptText size={25} />
                    </div>
                    <strong>No transactions for this month</strong>
                    <span>
                      Add your first transaction using the form.
                    </span>
                  </div>
                ) : (
                  <div className="table-wrapper">
                    <table>
                      <thead>
                        <tr>
                          <th>Transaction</th>
                          <th>Date</th>
                          <th>Payment</th>
                          <th>Amount</th>
                          <th>Actions</th>
                        </tr>
                      </thead>

                      <tbody>
                        {filteredTransactions.map((transaction) => (
                          <tr key={transaction._id}>
                            <td>
                              <div className="transaction-name">
                                <span
                                  className={`transaction-dot ${transaction.type}`}
                                />

                                <div>
                                  <strong>{transaction.category}</strong>
                                  <span>
                                    {transaction.note || transaction.type}
                                  </span>
                                </div>
                              </div>
                            </td>

                            <td>
                              {String(transaction.date).slice(0, 10)}
                            </td>

                            <td>{transaction.paymentMethod}</td>

                            <td
                              className={
                                transaction.type === "income"
                                  ? "amount-income"
                                  : "amount-expense"
                              }
                            >
                              {transaction.type === "income" ? "+" : "−"}
                              {money(transaction.amount)}
                            </td>

                            <td>
                              <div className="action-buttons">
                                <button
                                  className="table-action edit-action"
                                  type="button"
                                  onClick={() => handleEdit(transaction)}
                                  title="Edit transaction"
                                  aria-label="Edit transaction"
                                >
                                  <Pencil size={15} />
                                </button>

                                <button
                                  className="table-action delete-action"
                                  type="button"
                                  onClick={() =>
                                    handleDelete(transaction._id)
                                  }
                                  title="Delete transaction"
                                  aria-label="Delete transaction"
                                >
                                  <Trash2 size={15} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div className="panel form-panel">
                <div className="panel-heading">
                  <div>
                    <h3>
                      {editingId ? "Edit transaction" : "Add transaction"}
                    </h3>
                    <p>
                      {editingId
                        ? "Update your transaction details"
                        : "Record income or spending"}
                    </p>
                  </div>

                  {editingId && (
                    <button
                      className="icon-button"
                      type="button"
                      onClick={resetForm}
                      title="Cancel editing"
                      aria-label="Cancel editing"
                    >
                      <X size={17} />
                    </button>
                  )}
                </div>

                <form
                  onSubmit={handleSubmit}
                  className="transaction-form"
                >
                  <label>
                    Transaction type

                    <div className="type-toggle">
                      <button
                        type="button"
                        className={
                          form.type === "expense"
                            ? "type-option selected-expense"
                            : "type-option"
                        }
                        onClick={() =>
                          setForm({
                            ...form,
                            type: "expense",
                            category: "Food",
                          })
                        }
                      >
                        <TrendingDown size={16} />
                        Expense
                      </button>

                      <button
                        type="button"
                        className={
                          form.type === "income"
                            ? "type-option selected-income"
                            : "type-option"
                        }
                        onClick={() =>
                          setForm({
                            ...form,
                            type: "income",
                            category: "Salary",
                          })
                        }
                      >
                        <TrendingUp size={16} />
                        Income
                      </button>
                    </div>
                  </label>

                  <label>
                    Amount (₹)

                    <input
                      name="amount"
                      type="number"
                      min="0.01"
                      step="0.01"
                      placeholder="e.g. 500"
                      value={form.amount}
                      onChange={handleChange}
                      required
                    />
                  </label>

                  <div className="form-row">
                    <label>
                      Category

                      <select
                        name="category"
                        value={form.category}
                        onChange={handleChange}
                        required
                      >
                        {categories[form.type].map((category) => (
                          <option key={category} value={category}>
                            {category}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label>
                      Date

                      <input
                        name="date"
                        type="date"
                        value={form.date}
                        onChange={handleChange}
                        required
                      />
                    </label>
                  </div>

                  <label>
                    Payment method

                    <select
                      name="paymentMethod"
                      value={form.paymentMethod}
                      onChange={handleChange}
                      required
                    >
                      <option>UPI</option>
                      <option>Cash</option>
                      <option>Credit Card</option>
                      <option>Debit Card</option>
                      <option>Bank Transfer</option>
                      <option>Other</option>
                    </select>
                  </label>

                  <label>
                    Note <span className="optional-label">(optional)</span>

                    <input
                      name="note"
                      type="text"
                      maxLength="200"
                      placeholder="What was this transaction for?"
                      value={form.note}
                      onChange={handleChange}
                    />
                  </label>

                  <button
                    className="primary-button"
                    type="submit"
                    disabled={saving}
                  >
                    {saving ? (
                      "Saving..."
                    ) : (
                      <>
                        <Plus size={17} />
                        {editingId
                          ? "Save changes"
                          : "Add transaction"}
                      </>
                    )}
                  </button>
                </form>
              </div>
            </section>

            <footer className="footer">
              <span>PennyWise · Personal finance, made clearer.</span>
              <span>Keep track. Spend mindfully.</span>
            </footer>
          </>
        )}

        {/* SEPARATE BUDGETS PAGE */}
        {activePage === "budgets" && (
          <>
            <header className="topbar">
              <div>
                <p className="eyebrow">YOUR MONEY, IN CONTROL</p>
                <h2>Monthly Budgets</h2>
                <p className="subtitle">
                  Set category limits and track your spending throughout the
                  month.
                </p>
              </div>

              <div className="month-picker">
                <label htmlFor="budget-month">
                  <span>Viewing month</span>
                  <input
                    id="budget-month"
                    type="month"
                    value={month}
                    onChange={(event) => setMonth(event.target.value)}
                  />
                </label>
              </div>
            </header>

            {error && <div className="notice error-notice">{error}</div>}
            {message && (
              <div className="notice success-notice">{message}</div>
            )}

            <Budgets month={month} />

            <button
              className="primary-button back-dashboard-button"
              type="button"
              onClick={() => navigateTo("dashboard")}
            >
              ← Back to Dashboard
            </button>

            <footer className="footer">
              <span>PennyWise · Personal finance, made clearer.</span>
              <span>Keep track. Spend mindfully.</span>
            </footer>
          </>
        )}

        
        {/* SEPARATE SAVINGS GOALS PAGE */}
        {activePage === "savings" && (
          <SavingsGoals />
        )}

        {activePage === "bills" && <BillsSubscriptions />}

      </main>
    </div>
  );
}

export default App;
