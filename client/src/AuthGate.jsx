import { useEffect, useState } from "react";
import App from "./App.jsx";
import AuthPage from "./AuthPage.jsx";
import { getMe, getToken, setToken, clearToken } from "./api";

// Decides whether to show the login screen or the app.
function AuthGate() {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(Boolean(getToken()));

  // Restore the session on page reload.
  useEffect(() => {
    if (!getToken()) return;

    getMe()
      .then((data) => setUser(data.user))
      .catch(() => clearToken())
      .finally(() => setChecking(false));
  }, []);

  // Fired by api.js when the token expires or is rejected.
  useEffect(() => {
    const handleLogout = () => setUser(null);
    window.addEventListener("pennywise:logout", handleLogout);
    return () => window.removeEventListener("pennywise:logout", handleLogout);
  }, []);

  function handleAuthenticated(token, nextUser) {
    setToken(token);
    setUser(nextUser);
  }

  function handleLogout() {
    clearToken();
    setUser(null);
  }

  if (checking) {
    return <div className="auth-shell"><div className="empty-state">Loading...</div></div>;
  }

  if (!user) {
    return <AuthPage onAuthenticated={handleAuthenticated} />;
  }

  // key forces a fresh App (no leftover state) whenever a different user logs in.
  return <App key={user._id} user={user} onLogout={handleLogout} />;
}

export default AuthGate;
