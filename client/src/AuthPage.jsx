import { useState } from "react";
import { Wallet, LogIn, UserPlus } from "lucide-react";
import { loginUser, registerUser } from "./api";

function AuthPage({ onAuthenticated }) {
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const isRegister = mode === "register";

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  }

  function switchMode() {
    setMode(isRegister ? "login" : "register");
    setError("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    if (isRegister && !form.name.trim()) {
      setError("Please enter your name.");
      return;
    }

    if (!form.email.trim() || !form.password) {
      setError("Email and password are required.");
      return;
    }

    if (isRegister && form.password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setSubmitting(true);

    try {
      const data = isRegister
        ? await registerUser({
            name: form.name.trim(),
            email: form.email.trim(),
            password: form.password,
          })
        : await loginUser({
            email: form.email.trim(),
            password: form.password,
          });

      onAuthenticated(data.token, data.user);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Could not reach the server. Check that the backend is running."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-shell">
      <div className="auth-card">
        <div className="brand auth-brand">
          <div className="brand-icon">
            <Wallet size={23} />
          </div>
          <div>
            <h1>PennyWise</h1>
            <p>Personal finance</p>
          </div>
        </div>

        <h2 className="auth-title">
          {isRegister ? "Create your account" : "Welcome back"}
        </h2>
        <p className="auth-subtitle">
          {isRegister
            ? "Start tracking your money in a private workspace."
            : "Log in to see your dashboard."}
        </p>

        {error && <div className="notice error-notice">{error}</div>}

        <form className="transaction-form" onSubmit={handleSubmit}>
          {isRegister && (
            <label>
              Name
              <input
                name="name"
                type="text"
                maxLength="60"
                autoComplete="name"
                placeholder="Your name"
                value={form.name}
                onChange={handleChange}
              />
            </label>
          )}

          <label>
            Email
            <input
              name="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={form.email}
              onChange={handleChange}
            />
          </label>

          <label>
            Password
            <input
              name="password"
              type="password"
              autoComplete={isRegister ? "new-password" : "current-password"}
              placeholder={isRegister ? "At least 6 characters" : "Your password"}
              value={form.password}
              onChange={handleChange}
            />
          </label>

          <button className="primary-button" type="submit" disabled={submitting}>
            {submitting ? (
              "Please wait..."
            ) : isRegister ? (
              <>
                <UserPlus size={17} />
                Create account
              </>
            ) : (
              <>
                <LogIn size={17} />
                Log in
              </>
            )}
          </button>
        </form>

        <p className="auth-switch">
          {isRegister ? "Already have an account?" : "New to PennyWise?"}{" "}
          <button type="button" onClick={switchMode}>
            {isRegister ? "Log in" : "Create one"}
          </button>
        </p>
      </div>
    </div>
  );
}

export default AuthPage;
