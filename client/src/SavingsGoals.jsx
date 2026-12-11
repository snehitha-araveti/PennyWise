
import { useEffect, useState } from "react";
import {
    Target,
    Plus,
    Pencil,
    Trash2,
    X,
    PiggyBank,
    Trophy,
    CalendarDays
} from "lucide-react";

import {
    getSavingsGoals,
    createSavingsGoal,
    updateSavingsGoal,
    deleteSavingsGoal,
    createTransaction,
    deleteTransaction
} from "./api";

const today = () => {
    const date = new Date();

    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};

const emptyForm = () => ({
    name: "",
    targetAmount: "",
    currentAmount: "0",
    targetDate: "",
    note: ""
});

const money = (value) =>
    new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2
    }).format(Number(value) || 0);

function SavingsGoals() {
    const [goals, setGoals] = useState([]);
    const [form, setForm] = useState(emptyForm());
    const [editingId, setEditingId] = useState(null);
    const [showForm, setShowForm] = useState(false);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");
    const [contributionGoalId, setContributionGoalId] = useState(null);
    const [contribution, setContribution] = useState({
        amount: "",
        date: today(),
        paymentMethod: "UPI"
    });
    const [contributing, setContributing] = useState(false);

    async function loadGoals() {
        try {
            setError("");
            const data = await getSavingsGoals();
            setGoals(data);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Could not load savings goals. Check the backend."
            );
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        loadGoals();
    }, []);

    function handleChange(event) {
        const { name, value } = event.target;

        setForm((previous) => ({
            ...previous,
            [name]: value
        }));
    }

    function openCreateForm() {
        setForm(emptyForm());
        setEditingId(null);
        setError("");
        setMessage("");
        setShowForm(true);
    }

    function handleEdit(goal) {
        setForm({
            name: goal.name,
            targetAmount: String(goal.targetAmount),
            currentAmount: String(goal.currentAmount),
            targetDate: String(goal.targetDate).slice(0, 10),
            note: goal.note || ""
        });

        setEditingId(goal._id);
        setError("");
        setMessage("");
        setShowForm(true);
        window.scrollTo({ top: 0, behavior: "smooth" });
    }

    function resetForm() {
        setForm(emptyForm());
        setEditingId(null);
        setShowForm(false);
        setError("");
    }

    async function handleSubmit(event) {
        event.preventDefault();
        setError("");
        setMessage("");

        const target = Number(form.targetAmount);
        const current = Number(form.currentAmount);

        if (!form.name.trim()) {
            setError("Enter a name for your savings goal.");
            return;
        }

        if (!Number.isFinite(target) || target <= 0) {
            setError("Target amount must be greater than zero.");
            return;
        }

        if (!Number.isFinite(current) || current < 0) {
            setError("Current savings cannot be negative.");
            return;
        }

        if (!form.targetDate || form.targetDate < today()) {
            setError("Choose today or a future date as your target date.");
            return;
        }

        const payload = {
            name: form.name.trim(),
            targetAmount: target,
            currentAmount: current,
            targetDate: form.targetDate,
            note: form.note.trim()
        };

        try {
            setSaving(true);

            if (editingId) {
                await updateSavingsGoal(editingId, payload);
                setMessage("Savings goal updated successfully.");
            } else {
                await createSavingsGoal(payload);
                setMessage("Savings goal created successfully.");
            }

            resetForm();
            await loadGoals();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Could not save the savings goal."
            );
        } finally {
            setSaving(false);
        }
    }

    function openContributionForm(goal) {
        setContributionGoalId(goal._id);
        setContribution({ amount: "", date: today(), paymentMethod: "UPI" });
        setError("");
        setMessage("");
    }

    function closeContributionForm() {
        setContributionGoalId(null);
        setContribution({ amount: "", date: today(), paymentMethod: "UPI" });
    }

    async function handleContributionSubmit(event, goal) {
        event.preventDefault();
        setError("");
        setMessage("");

        const amount = Number(contribution.amount);
        const current = Number(goal.currentAmount);
        const target = Number(goal.targetAmount);

        if (!Number.isFinite(amount) || amount <= 0) {
            setError("Contribution amount must be greater than zero.");
            return;
        }
        if (!contribution.date) {
            setError("Choose a contribution date.");
            return;
        }
        if (current >= target) {
            setError("This goal has already been reached.");
            return;
        }

        let createdTransactionId = null;
        setContributing(true);
        try {
            // Record the contribution as an ordinary expense first.
            const transactionResponse = await createTransaction({
                amount,
                type: "expense",
                category: "Savings Contribution",
                date: contribution.date,
                paymentMethod: contribution.paymentMethod,
                note: `Contribution to savings goal: ${goal.name}`,
                savingsGoalId: goal._id
            });
            createdTransactionId = transactionResponse.data?.transaction?._id;

            try {
                await updateSavingsGoal(goal._id, {
                    name: goal.name,
                    targetAmount: target,
                    currentAmount: current + amount,
                    targetDate: String(goal.targetDate).slice(0, 10),
                    note: goal.note || ""
                });
            } catch (goalError) {
                // Best-effort rollback so a failed goal update does not leave an expense behind.
                if (createdTransactionId) {
                    try {
                        await deleteTransaction(createdTransactionId);
                    } catch (rollbackError) {
                        // The error below explains that the two records may need checking.
                    }
                }
                throw new Error(
                    goalError.response?.data?.message ||
                    "The goal could not be updated. Please check your transactions before retrying."
                );
            }

            closeContributionForm();
            setMessage(`${money(amount)} contribution recorded for ${goal.name}.`);
            await loadGoals();
        } catch (err) {
            setError(
                err.response?.data?.message || err.message ||
                "Could not record the contribution. Please check your data before retrying."
            );
        } finally {
            setContributing(false);
        }
    }

    async function handleDelete(id) {
        if (!window.confirm("Delete this savings goal permanently?")) {
            return;
        }

        try {
            setError("");
            setMessage("");

            await deleteSavingsGoal(id);

            if (editingId === id) {
                resetForm();
            }

            setMessage("Savings goal deleted successfully.");
            await loadGoals();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Could not delete the savings goal."
            );
        }
    }

    const totalTarget = goals.reduce(
        (sum, goal) => sum + Number(goal.targetAmount),
        0
    );

    const totalSaved = goals.reduce(
        (sum, goal) => sum + Number(goal.currentAmount),
        0
    );

    const completedGoals = goals.filter(
        (goal) => Number(goal.currentAmount) >= Number(goal.targetAmount)
    ).length;

    const remaining = goals.reduce(
        (sum, goal) =>
            sum + Math.max(
                0,
                Number(goal.targetAmount) - Number(goal.currentAmount)
            ),
        0
    );

    return (
        <>
            <header className="topbar">
                <div>
                    <p className="eyebrow">SAVE WITH A PURPOSE</p>
                    <h2>Savings Goals</h2>
                    <p className="subtitle">
                        Turn your plans into goals and track every step forward.
                    </p>
                </div>

                <button
                    className="primary-button"
                    type="button"
                    onClick={openCreateForm}
                >
                    <Plus size={18} />
                    Create Goal
                </button>
            </header>

            {error && <div className="notice error-notice">{error}</div>}
            {message && (
                <div className="notice success-notice">{message}</div>
            )}

            <section className="summary-grid savings-summary-grid">
                <div className="summary-card">
                    <div className="summary-top">
                        <span>Total saved</span>
                        <div className="summary-icon income-icon">
                            <PiggyBank size={19} />
                        </div>
                    </div>
                    <h3>{money(totalSaved)}</h3>
                    <p className="card-foot">Across all your goals</p>
                </div>

                <div className="summary-card">
                    <div className="summary-top">
                        <span>Total target</span>
                        <div className="summary-icon balance-icon">
                            <Target size={19} />
                        </div>
                    </div>
                    <h3>{money(totalTarget)}</h3>
                    <p className="card-foot">Your combined savings targets</p>
                </div>

                <div className="summary-card">
                    <div className="summary-top">
                        <span>Still to save</span>
                        <div className="summary-icon expense-icon">
                            <CalendarDays size={19} />
                        </div>
                    </div>
                    <h3>{money(remaining)}</h3>
                    <p className="card-foot">Remaining across incomplete goals</p>
                </div>

                <div className="summary-card">
                    <div className="summary-top">
                        <span>Goals completed</span>
                        <div className="summary-icon count-icon">
                            <Trophy size={19} />
                        </div>
                    </div>
                    <h3>{completedGoals} / {goals.length}</h3>
                    <p className="card-foot">Targets you have reached</p>
                </div>
            </section>

            {showForm && (
                <section className="panel savings-form-panel">
                    <div className="panel-heading">
                        <div>
                            <h3>{editingId ? "Edit savings goal" : "Create a savings goal"}</h3>
                            <p>Decide what you are saving for.</p>
                        </div>

                        <button
                            className="icon-button"
                            type="button"
                            onClick={resetForm}
                            aria-label="Close form"
                        >
                            <X size={18} />
                        </button>
                    </div>

                    <form className="transaction-form" onSubmit={handleSubmit}>
                        <label>
                            Goal name
                            <input
                                name="name"
                                value={form.name}
                                onChange={handleChange}
                                maxLength={80}
                                placeholder="e.g. New laptop"
                                required
                            />
                        </label>

                        <div className="form-row">
                            <label>
                                Target amount (₹)
                                <input
                                    name="targetAmount"
                                    type="number"
                                    min="0.01"
                                    step="0.01"
                                    value={form.targetAmount}
                                    onChange={handleChange}
                                    placeholder="e.g. 50000"
                                    required
                                />
                            </label>

                            <label>
                                Already saved (₹)
                                <input
                                    name="currentAmount"
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    value={form.currentAmount}
                                    onChange={handleChange}
                                    required
                                />
                            </label>
                        </div>

                        <label>
                            Target date
                            <input
                                name="targetDate"
                                type="date"
                                min={today()}
                                value={form.targetDate}
                                onChange={handleChange}
                                required
                            />
                        </label>

                        <label>
                            Note <span className="optional-label">(optional)</span>
                            <input
                                name="note"
                                value={form.note}
                                onChange={handleChange}
                                maxLength={200}
                                placeholder="Why is this goal important?"
                            />
                        </label>

                        <div className="savings-form-actions">
                            <button
                                className="primary-button"
                                type="submit"
                                disabled={saving}
                            >
                                {saving ? "Saving..." : editingId ? "Save Changes" : "Create Goal"}
                            </button>

                            <button
                                className="secondary-button"
                                type="button"
                                onClick={resetForm}
                            >
                                Cancel
                            </button>
                        </div>
                    </form>
                </section>
            )}

            <section className="savings-goals-section">
                <div className="panel-heading savings-list-heading">
                    <div>
                        <h3>Your goals</h3>
                        <p>Keep moving closer to what matters to you.</p>
                    </div>

                    <span className="count-pill">{goals.length} goals</span>
                </div>

                {loading ? (
                    <div className="panel empty-state">Loading savings goals...</div>
                ) : goals.length === 0 ? (
                    <div className="panel empty-state">
                        <div className="empty-icon">
                            <Target size={27} />
                        </div>
                        <strong>No savings goals yet</strong>
                        <span>Create your first goal to start tracking your progress.</span>
                        <button
                            className="primary-button"
                            type="button"
                            onClick={openCreateForm}
                        >
                            <Plus size={17} />
                            Create your first goal
                        </button>
                    </div>
                ) : (
                    <div className="savings-goals-grid">
                        {goals.map((goal) => {
                            const target = Number(goal.targetAmount);
                            const saved = Number(goal.currentAmount);
                            const percentage = target > 0
                                ? (saved / target) * 100
                                : 0;
                            const progress = Math.min(percentage, 100);
                            const completed = saved >= target;
                            const daysLeft = Math.ceil(
                                (new Date(`${String(goal.targetDate).slice(0, 10)}T00:00:00`) -
                                    new Date(`${today()}T00:00:00`)) / 86400000
                            );

                            return (
                                <article className="panel savings-goal-card" key={goal._id}>
                                    <div className="savings-goal-top">
                                        <div className="savings-goal-icon">
                                            {completed ? <Trophy size={22} /> : <Target size={22} />}
                                        </div>

                                        <div className="action-buttons">
                                            <button
                                                className="table-action edit-action"
                                                type="button"
                                                onClick={() => handleEdit(goal)}
                                                aria-label={`Edit ${goal.name}`}
                                                title="Edit goal"
                                            >
                                                <Pencil size={15} />
                                            </button>

                                            <button
                                                className="table-action delete-action"
                                                type="button"
                                                onClick={() => handleDelete(goal._id)}
                                                aria-label={`Delete ${goal.name}`}
                                                title="Delete goal"
                                            >
                                                <Trash2 size={15} />
                                            </button>
                                        </div>
                                    </div>

                                    <div className="savings-goal-title">
                                        <h3>{goal.name}</h3>
                                        <span className={`goal-status ${completed ? "goal-completed" : ""}`}>
                                            {completed ? "Goal reached" : "In progress"}
                                        </span>
                                    </div>

                                    {goal.note && <p className="savings-goal-note">{goal.note}</p>}

                                    <div className="savings-amounts">
                                        <strong>{money(saved)}</strong>
                                        <span>of {money(target)}</span>
                                    </div>

                                    <div
                                        className="savings-progress-track"
                                        role="progressbar"
                                        aria-valuenow={Math.round(progress)}
                                        aria-valuemin={0}
                                        aria-valuemax={100}
                                        aria-label={`${goal.name} progress`}
                                    >
                                        <div
                                            className={`savings-progress-fill ${completed ? "completed" : ""}`}
                                            style={{ width: `${progress}%` }}
                                        />
                                    </div>

                                    <div className="savings-progress-bottom">
                                        <strong>{Math.round(percentage)}% saved</strong>
                                        <span>{money(Math.max(0, target - saved))} left</span>
                                    </div>

                                    <div className="savings-goal-date">
                                        <CalendarDays size={16} />
                                        <span>
                                            {completed
                                                ? "Target achieved"
                                                : daysLeft === 0
                                                    ? "Target date is today"
                                                    : daysLeft < 0
                                                        ? "Target date has passed"
                                                        : `${daysLeft} days left`}
                                        </span>
                                        <span>{String(goal.targetDate).slice(0, 10)}</span>
                                    </div>

                                    {!completed && (
                                        <button
                                            className="primary-button"
                                            type="button"
                                            onClick={() => openContributionForm(goal)}
                                        >
                                            <Plus size={16} /> Add Contribution
                                        </button>
                                    )}

                                    {contributionGoalId === goal._id && (
                                        <form
                                            className="transaction-form savings-contribution-form"
                                            onSubmit={(event) => handleContributionSubmit(event, goal)}
                                        >
                                            <h4>Add to {goal.name}</h4>
                                            <label>
                                                Contribution amount (₹)
                                                <input
                                                    type="number"
                                                    min="0.01"
                                                    step="0.01"
                                                    max={Math.max(0, target - saved)}
                                                    value={contribution.amount}
                                                    onChange={(event) => setContribution((previous) => ({ ...previous, amount: event.target.value }))}
                                                    placeholder="Enter amount"
                                                    required
                                                />
                                            </label>
                                            <label>
                                                Date
                                                <input
                                                    type="date"
                                                    max={today()}
                                                    value={contribution.date}
                                                    onChange={(event) => setContribution((previous) => ({ ...previous, date: event.target.value }))}
                                                    required
                                                />
                                            </label>
                                            <label>
                                                Payment method
                                                <select
                                                    value={contribution.paymentMethod}
                                                    onChange={(event) => setContribution((previous) => ({ ...previous, paymentMethod: event.target.value }))}
                                                >
                                                    <option value="Cash">Cash</option>
                                                    <option value="UPI">UPI</option>
                                                    <option value="Credit Card">Credit Card</option>
                                                    <option value="Debit Card">Debit Card</option>
                                                    <option value="Bank Transfer">Bank Transfer</option>
                                                    <option value="Other">Other</option>
                                                </select>
                                            </label>
                                            <div className="savings-form-actions">
                                                <button className="primary-button" type="submit" disabled={contributing}>
                                                    {contributing ? "Recording..." : "Record Contribution"}
                                                </button>
                                                <button className="secondary-button" type="button" onClick={closeContributionForm} disabled={contributing}>
                                                    Cancel
                                                </button>
                                            </div>
                                        </form>
                                    )}
                                </article>
                            );
                        })}
                    </div>
                )}
            </section>

            <footer className="footer">
                <span>PennyWise · Personal finance, made clearer.</span>
                <span>Small steps. Meaningful goals.</span>
            </footer>
        </>
    );
}

export default SavingsGoals;
