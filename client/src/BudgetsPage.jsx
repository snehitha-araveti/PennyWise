
import { Wallet, ArrowLeft } from "lucide-react";
import Budgets from "./Budgets";

function BudgetsPage({ month, onMonthChange, refreshKey, onBack }) {
  return (
    <main className="main-content">
      <header className="topbar">
        <div>
          <p className="eyebrow">YOUR MONEY, IN CONTROL</p>
          <h2>Monthly Budgets</h2>
          <p className="subtitle">
            Set category limits and track your spending throughout the month.
          </p>
        </div>

        <div className="month-picker">
          <label htmlFor="budget-month">
            <span>Viewing month</span>
            <input
              id="budget-month"
              type="month"
              value={month}
              onChange={(event) => onMonthChange(event.target.value)}
            />
          </label>
        </div>
      </header>

      <section className="panel budget-page-intro">
        <div className="budget-page-icon">
          <Wallet size={25} />
        </div>
        <div>
          <h3>Plan your spending</h3>
          <p>
            Create a monthly limit for each expense category. Your spending
            progress updates when transactions change.
          </p>
        </div>
      </section>

      <Budgets month={month} refreshKey={refreshKey} />

      <button className="back-dashboard-button" onClick={onBack}>
        <ArrowLeft size={17} />
        Back to Dashboard
      </button>
    </main>
  );
}

export default BudgetsPage;
