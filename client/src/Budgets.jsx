
import { useEffect, useState } from "react";
import { getBudgets, saveBudget, deleteBudget } from "./api";
import { Trash2, Wallet } from "lucide-react";

const categories = [
    "Food",
    "Transport",
    "Shopping",
    "Bills",
    "Entertainment",
    "Health",
    "Education",
    "Other"
];

function Budgets({ month, refreshKey }) {
    const [budgets, setBudgets] = useState([]);
    const [category, setCategory] = useState("Food");
    const [amount, setAmount] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const loadBudgets = async () => {
        try {
            setError("");
            const data = await getBudgets(month);
            setBudgets(data);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Could not load budgets. Check whether the backend is running."
            );
        }
    };

    useEffect(() => {
        loadBudgets();
    }, [month, refreshKey]);

    const handleSave = async (e) => {
        e.preventDefault();

        if (!amount || Number(amount) <= 0) {
            setError("Enter a budget amount greater than zero.");
            return;
        }

        try {
            setLoading(true);
            setError("");

            await saveBudget({
                category,
                month,
                amount: Number(amount)
            });

            setAmount("");
            await loadBudgets();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Could not save the budget."
            );
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id) => {
        try {
            setError("");
            await deleteBudget(id);
            await loadBudgets();
        } catch (err) {
            setError("Could not delete the budget.");
        }
    };

    return (
        <section className="budgets-section">
            <div className="budgets-heading">
                <div>
                    <h2>
                        <Wallet size={22} /> Monthly Budgets
                    </h2>
                    <p>Plan your spending for {month}</p>
                </div>
            </div>

            <form className="budget-form" onSubmit={handleSave}>
                <label>
                    Category
                    <select
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                    >
                        {categories.map((item) => (
                            <option key={item} value={item}>
                                {item}
                            </option>
                        ))}
                    </select>
                </label>

                <label>
                    Monthly limit (₹)
                    <input
                        type="number"
                        min="0.01"
                        step="0.01"
                        placeholder="e.g. 5000"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        required
                    />
                </label>

                <button type="submit" disabled={loading}>
                    {loading ? "Saving..." : "Save Budget"}
                </button>
            </form>

            {error && <p className="budget-error">{error}</p>}

            {budgets.length === 0 ? (
                <p className="budget-empty">
                    No budgets for this month yet. Add your first budget above.
                </p>
            ) : (
                <div className="budget-list">
                    {budgets.map((budget) => {
                        const percentage = Number(budget.percentage) || 0;
                        const exceeded = budget.exceeded;
                        const progress = Math.min(percentage, 100);

                        return (
                            <article
                                className="budget-card"
                                key={budget._id}
                            >
                                <div className="budget-card-top">
                                    <div>
                                        <h3>{budget.category}</h3>
                                        <p>
                                            ₹{Number(budget.spent).toLocaleString("en-IN", {
                                                maximumFractionDigits: 2
                                            })}{" "}
                                            spent of ₹{Number(budget.amount).toLocaleString("en-IN", {
                                                maximumFractionDigits: 2
                                            })}
                                        </p>
                                    </div>

                                    <button
                                        type="button"
                                        className="budget-delete"
                                        onClick={() => handleDelete(budget._id)}
                                        aria-label={`Delete ${budget.category} budget`}
                                        title="Delete budget"
                                    >
                                        <Trash2 size={18} />
                                    </button>
                                </div>

                                <div
                                    className="budget-progress-track"
                                    role="progressbar"
                                    aria-valuenow={Math.round(percentage)}
                                    aria-valuemin={0}
                                    aria-valuemax={100}
                                    aria-label={`${budget.category} budget used`}
                                >
                                    <div
                                        className={`budget-progress-fill ${
                                            exceeded ? "over-budget" : ""
                                        }`}
                                        style={{ width: `${progress}%` }}
                                    />
                                </div>

                                <div className="budget-card-bottom">
                                    <span>
                                        {Math.round(percentage)}% used
                                    </span>

                                    <strong className={exceeded ? "over-budget-text" : ""}>
                                        {exceeded
                                            ? `Over budget by ₹${Math.abs(Number(budget.remaining)).toLocaleString("en-IN", {
                                                maximumFractionDigits: 2
                                            })}`
                                            : `₹${Number(budget.remaining).toLocaleString("en-IN", {
                                                maximumFractionDigits: 2
                                            })} remaining`}
                                    </strong>
                                </div>

                                {exceeded && (
                                    <p className="budget-warning">
                                        You've exceeded your budget for {budget.category}.
                                    </p>
                                )}
                            </article>
                        );
                    })}
                </div>
            )}
        </section>
    );
}

export default Budgets;
