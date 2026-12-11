
import { useEffect, useMemo, useState } from "react";
import {
  Plus,
  Pencil,
  Trash2,
  X,
  Receipt,
  CalendarDays,
  CreditCard,
  CheckCircle2,
  Clock,
  AlertCircle,
  RefreshCw,
  Pause,
  Play,
  Wallet
} from "lucide-react";

import {
  getRecurringPayments,
  createRecurringPayment,
  updateRecurringPayment,
  markRecurringPaymentPaid,
  deleteRecurringPayment
} from "./api";

const todayString = () => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const emptyForm = () => ({
  name: "",
  type: "bill",
  category: "Utilities",
  amount: "",
  frequency: "monthly",
  nextDueDate: todayString(),
  paymentMethod: "UPI",
  status: "active",
  note: ""
});

const formatMoney = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2
  }).format(Number(amount) || 0);

const formatDate = (value) =>
  new Date(value).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  });

const getDueStatus = (payment) => {
  if (payment.status === "paused") return "Paused";

  const due = new Date(payment.nextDueDate);
  const today = new Date(`${todayString()}T00:00:00`);

  due.setHours(0, 0, 0, 0);

  const difference = Math.round(
    (due.getTime() - today.getTime()) / 86400000
  );

  if (difference < 0) return "Overdue";
  if (difference === 0) return "Due today";
  if (difference <= 7) return "Due soon";

  return "Upcoming";
};

export default function BillsSubscriptions() {
  const [payments, setPayments] = useState([]);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [actionId, setActionId] = useState(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadPayments = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await getRecurringPayments();
      setPayments(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to load bills and subscriptions."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPayments();
  }, []);

  const resetForm = () => {
    setForm(emptyForm());
    setEditingId(null);
    setShowForm(false);
  };

  const openCreateForm = () => {
    setForm(emptyForm());
    setEditingId(null);
    setError("");
    setMessage("");
    setShowForm(true);
  };

  const openEditForm = (payment) => {
    setForm({
      name: payment.name,
      type: payment.type,
      category: payment.category,
      amount: String(payment.amount),
      frequency: payment.frequency,
      nextDueDate: todayString.call(null)
        ? new Date(payment.nextDueDate).getFullYear() +
          "-" +
          String(new Date(payment.nextDueDate).getMonth() + 1).padStart(2, "0") +
          "-" +
          String(new Date(payment.nextDueDate).getDate()).padStart(2, "0")
        : todayString(),
      paymentMethod: payment.paymentMethod || "UPI",
      status: payment.status || "active",
      note: payment.note || ""
    });

    setEditingId(payment._id);
    setError("");
    setMessage("");
    setShowForm(true);
  };

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");
    setMessage("");

    if (!form.name.trim() || !form.category.trim()) {
      setError("Please enter the payment name and category.");
      return;
    }

    if (!Number.isFinite(Number(form.amount)) || Number(form.amount) <= 0) {
      setError("Amount must be greater than zero.");
      return;
    }

    if (!form.nextDueDate) {
      setError("Please select the next due date.");
      return;
    }

    const payload = {
      ...form,
      name: form.name.trim(),
      category: form.category.trim(),
      amount: Number(form.amount)
    };

    try {
      setSaving(true);

      if (editingId) {
        await updateRecurringPayment(editingId, payload);
        setMessage("Payment updated successfully.");
      } else {
        await createRecurringPayment(payload);
        setMessage("Payment added successfully.");
      }

      resetForm();
      await loadPayments();
      setMessage(
        editingId
          ? "Payment updated successfully."
          : "Payment added successfully."
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to save payment. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  
  
const handleMarkPaid = async (payment) => {
  const confirmed = window.confirm(
    `Mark ${payment.name} as paid? This will also record an expense.`
  );

  if (!confirmed) return;

  try {
    setError("");
    setMessage("");
    setActionId(payment._id);

    const result = await markRecurringPaymentPaid(payment._id);

    setPayments((currentPayments) =>
      currentPayments.map((item) =>
        item._id === payment._id ? result.payment : item
      )
    );

    setMessage(
      `${payment.name} marked as paid. Expense recorded successfully.`
    );
  } catch (err) {
    setError(
      err.response?.data?.message ||
        "Unable to record payment. Please try again."
    );
  } finally {
    setActionId(null);
  }
};



  const handleToggleStatus = async (payment) => {
    const nextStatus =
      payment.status === "paused" ? "active" : "paused";

    try {
      setError("");
      setMessage("");
      setActionId(payment._id);

      await updateRecurringPayment(payment._id, {
        status: nextStatus
      });

      await loadPayments();

      setMessage(
        nextStatus === "paused"
          ? "Payment paused."
          : "Payment resumed."
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to update payment status."
      );
    } finally {
      setActionId(null);
    }
  };

  const handleDelete = async (payment) => {
    if (
      !window.confirm(
        `Delete "${payment.name}"? This cannot be undone.`
      )
    ) {
      return;
    }

    try {
      setError("");
      setMessage("");
      setActionId(payment._id);

      await deleteRecurringPayment(payment._id);
      await loadPayments();

      setMessage(`${payment.name} deleted successfully.`);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to delete payment."
      );
    } finally {
      setActionId(null);
    }
  };

  const summary = useMemo(() => {
    const active = payments.filter(
      (payment) => payment.status === "active"
    );

    const overdue = active.filter(
      (payment) => getDueStatus(payment) === "Overdue"
    );

    const dueSoon = active.filter((payment) =>
      ["Due today", "Due soon"].includes(getDueStatus(payment))
    );

    return {
      activeCount: active.length,
      monthlyTotal: active.reduce((total, payment) => {
        const amount = Number(payment.amount) || 0;

        const monthlyAmount = {
          weekly: amount * 52 / 12,
          monthly: amount,
          quarterly: amount / 3,
          yearly: amount / 12
        }[payment.frequency] || 0;

        return total + monthlyAmount;
      }, 0),
      overdueCount: overdue.length,
      dueSoonCount: dueSoon.length
    };
  }, [payments]);

  const visiblePayments = useMemo(() => {
    return payments
      .filter((payment) => {
        if (filter === "bills" && payment.type !== "bill") {
          return false;
        }

        if (
          filter === "subscriptions" &&
          payment.type !== "subscription"
        ) {
          return false;
        }

        const query = search.trim().toLowerCase();

        return (
          !query ||
          payment.name.toLowerCase().includes(query) ||
          payment.category.toLowerCase().includes(query)
        );
      })
      .sort(
        (a, b) =>
          new Date(a.nextDueDate) - new Date(b.nextDueDate)
      );
  }, [payments, filter, search]);

  return (
    <div className="bills-page">
      <div className="bills-page-header">
        <div>
          <p className="bills-eyebrow">STAY ON TOP OF PAYMENTS</p>
          <h1>Bills &amp; Subscriptions</h1>
          <p className="bills-subtitle">
            Manage recurring expenses and never miss a due date.
          </p>
        </div>

        <button
          type="button"
          className="bills-primary-button"
          onClick={openCreateForm}
        >
          <Plus size={18} />
          Add Payment
        </button>
      </div>

      {message && (
        <div className="bills-message bills-success">
          <CheckCircle2 size={18} />
          {message}
          <button
            type="button"
            aria-label="Dismiss message"
            onClick={() => setMessage("")}
          >
            <X size={16} />
          </button>
        </div>
      )}

      {error && (
        <div className="bills-message bills-error">
          <AlertCircle size={18} />
          {error}
          <button
            type="button"
            aria-label="Dismiss error"
            onClick={() => setError("")}
          >
            <X size={16} />
          </button>
        </div>
      )}

      <div className="bills-summary-grid">
        <div className="bills-summary-card">
          <div className="bills-summary-top">
            <span>Estimated monthly cost</span>
            <span className="bills-summary-icon purple">
              <Wallet size={20} />
            </span>
          </div>
          <h2>{formatMoney(summary.monthlyTotal)}</h2>
          <p>Equivalent monthly recurring expenses</p>
        </div>

        <div className="bills-summary-card">
          <div className="bills-summary-top">
            <span>Active payments</span>
            <span className="bills-summary-icon green">
              <RefreshCw size={20} />
            </span>
          </div>
          <h2>{summary.activeCount}</h2>
          <p>Bills and subscriptions currently active</p>
        </div>

        <div className="bills-summary-card">
          <div className="bills-summary-top">
            <span>Due soon</span>
            <span className="bills-summary-icon orange">
              <Clock size={20} />
            </span>
          </div>
          <h2>{summary.dueSoonCount}</h2>
          <p>Due today or within the next 7 days</p>
        </div>

        <div className="bills-summary-card">
          <div className="bills-summary-top">
            <span>Overdue</span>
            <span className="bills-summary-icon red">
              <AlertCircle size={20} />
            </span>
          </div>
          <h2>{summary.overdueCount}</h2>
          <p>Active payments past their due date</p>
        </div>
      </div>

      {showForm && (
        <section className="bills-form-panel">
          <div className="bills-form-heading">
            <div>
              <h2>{editingId ? "Edit Payment" : "Add Recurring Payment"}</h2>
              <p>Enter the details for your bill or subscription.</p>
            </div>

            <button
              type="button"
              className="bills-icon-button"
              onClick={resetForm}
              aria-label="Close form"
            >
              <X size={19} />
            </button>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="bills-form-grid">
              <label>
                Payment name *
                <input
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="e.g. Internet, Netflix"
                  maxLength={100}
                  required
                />
              </label>

              <label>
                Type *
                <select
                  name="type"
                  value={form.type}
                  onChange={handleChange}
                  required
                >
                  <option value="bill">Bill</option>
                  <option value="subscription">Subscription</option>
                </select>
              </label>

              <label>
                Category *
                <input
                  name="category"
                  value={form.category}
                  onChange={handleChange}
                  placeholder="e.g. Utilities, Entertainment"
                  maxLength={50}
                  required
                />
              </label>

              <label>
                Amount (₹) *
                <input
                  name="amount"
                  type="number"
                  value={form.amount}
                  onChange={handleChange}
                  min="0.01"
                  step="0.01"
                  placeholder="0.00"
                  required
                />
              </label>

              <label>
                Billing frequency *
                <select
                  name="frequency"
                  value={form.frequency}
                  onChange={handleChange}
                  required
                >
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                  <option value="quarterly">Quarterly</option>
                  <option value="yearly">Yearly</option>
                </select>
              </label>

              <label>
                Next due date *
                <input
                  name="nextDueDate"
                  type="date"
                  value={form.nextDueDate}
                  onChange={handleChange}
                  required
                />
              </label>

              <label>
                Payment method
                <select
                  name="paymentMethod"
                  value={form.paymentMethod}
                  onChange={handleChange}
                >
                  <option value="UPI">UPI</option>
                  <option value="Card">Card</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                  <option value="Cash">Cash</option>
                  <option value="Other">Other</option>
                </select>
              </label>

              <label>
                Status
                <select
                  name="status"
                  value={form.status}
                  onChange={handleChange}
                >
                  <option value="active">Active</option>
                  <option value="paused">Paused</option>
                </select>
              </label>

              <label className="bills-full-width">
                Note (optional)
                <textarea
                  name="note"
                  value={form.note}
                  onChange={handleChange}
                  placeholder="Add any useful details..."
                  rows={3}
                  maxLength={200}
                />
              </label>
            </div>

            <div className="bills-form-actions">
              <button
                type="submit"
                className="bills-primary-button"
                disabled={saving}
              >
                {saving
                  ? "Saving..."
                  : editingId
                    ? "Save Changes"
                    : "Add Payment"}
              </button>

              <button
                type="button"
                className="bills-secondary-button"
                onClick={resetForm}
                disabled={saving}
              >
                Cancel
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="bills-list-section">
        <div className="bills-list-heading">
          <div>
            <h2>Your recurring payments</h2>
            <p>Review due dates, payment details, and status.</p>
          </div>

          <span className="bills-count-badge">
            {visiblePayments.length} payments
          </span>
        </div>

        <div className="bills-toolbar">
          <div className="bills-filter-tabs">
            {[
              { value: "all", label: "All" },
              { value: "bills", label: "Bills" },
              { value: "subscriptions", label: "Subscriptions" }
            ].map((item) => (
              <button
                type="button"
                key={item.value}
                className={
                  filter === item.value ? "active" : ""
                }
                onClick={() => setFilter(item.value)}
              >
                {item.label}
              </button>
            ))}
          </div>

          <input
            className="bills-search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search payments..."
            aria-label="Search payments"
          />
        </div>

        {loading ? (
          <div className="bills-empty-state">
            <RefreshCw size={28} />
            <h3>Loading payments...</h3>
          </div>
        ) : visiblePayments.length === 0 ? (
          <div className="bills-empty-state">
            <Receipt size={38} />
            <h3>No payments found</h3>
            <p>
              Add a bill or subscription to start tracking recurring expenses.
            </p>

            {!search && (
              <button
                type="button"
                className="bills-primary-button"
                onClick={openCreateForm}
              >
                <Plus size={18} />
                Add your first payment
              </button>
            )}
          </div>
        ) : (
          <div className="bills-payment-list">
            {visiblePayments.map((payment) => {
              const dueStatus = getDueStatus(payment);
              const busy = actionId === payment._id;

              return (
                <article
                  className="bills-payment-card"
                  key={payment._id}
                >
                  <div className="bills-payment-main">
                    <div className="bills-payment-icon">
                      {payment.type === "subscription" ? (
                        <CreditCard size={22} />
                      ) : (
                        <Receipt size={22} />
                      )}
                    </div>

                    <div className="bills-payment-info">
                      <div className="bills-payment-title-row">
                        <h3>{payment.name}</h3>

                        <span
                          className={`bills-status bills-status-${dueStatus
                            .toLowerCase()
                            .replaceAll(" ", "-")}`}
                        >
                          {dueStatus}
                        </span>
                      </div>

                      <p>
                        {payment.category} ·{" "}
                        {payment.type === "bill"
                          ? "Bill"
                          : "Subscription"}
                      </p>

                      <div className="bills-payment-meta">
                        <span>
                          <RefreshCw size={14} />
                          {payment.frequency.charAt(0).toUpperCase() +
                            payment.frequency.slice(1)}
                        </span>

                        <span>
                          <CalendarDays size={14} />
                          Due {formatDate(payment.nextDueDate)}
                        </span>

                        <span>
                          <CreditCard size={14} />
                          {payment.paymentMethod || "UPI"}
                        </span>
                      </div>

                      {payment.lastPaidDate && (
                        <p className="bills-last-paid">
                          Last paid: {formatDate(payment.lastPaidDate)}
                        </p>
                      )}

                      {payment.note && (
                        <p className="bills-payment-note">
                          {payment.note}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="bills-payment-actions">
                    <strong className="bills-payment-amount">
                      {formatMoney(payment.amount)}
                    </strong>

                    <div className="bills-action-buttons">
                      {payment.status === "active" && (
                        <button
                          type="button"
                          className="bills-paid-button"
                          onClick={() => handleMarkPaid(payment)}
                          disabled={busy}
                        >
                          <CheckCircle2 size={15} />
                          {busy ? "Please wait..." : "Mark as Paid"}
                        </button>
                      )}

                      <button
                        type="button"
                        className="bills-icon-button"
                        title="Edit payment"
                        aria-label={`Edit ${payment.name}`}
                        onClick={() => openEditForm(payment)}
                      >
                        <Pencil size={16} />
                      </button>

                      <button
                        type="button"
                        className="bills-icon-button"
                        title={
                          payment.status === "paused"
                            ? "Resume payment"
                            : "Pause payment"
                        }
                        aria-label={
                          payment.status === "paused"
                            ? `Resume ${payment.name}`
                            : `Pause ${payment.name}`
                        }
                        onClick={() => handleToggleStatus(payment)}
                        disabled={busy}
                      >
                        {payment.status === "paused" ? (
                          <Play size={16} />
                        ) : (
                          <Pause size={16} />
                        )}
                      </button>

                      <button
                        type="button"
                        className="bills-icon-button bills-delete-button"
                        title="Delete payment"
                        aria-label={`Delete ${payment.name}`}
                        onClick={() => handleDelete(payment)}
                        disabled={busy}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
