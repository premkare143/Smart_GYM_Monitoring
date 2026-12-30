import { useState } from "react";
import { api } from "../api";
import Icon from "../design/Icon";

export default function Login({ onLogin }) {
  const [mode, setMode] = useState("login"); // login | question | reset
  const [userId, setUserId] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [busy, setBusy] = useState(false);

  const go = (m) => {
    setMode(m);
    setError("");
    setInfo("");
  };

  const run = async (fn) => {
    setError("");
    setInfo("");
    setBusy(true);
    try {
      await fn();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const login = (e) => {
    e.preventDefault();
    run(async () => {
      const d = await api("/auth/login", "POST", { userId, password });
      onLogin(d.token, d.user);
    });
  };

  const getQuestion = (e) => {
    e.preventDefault();
    run(async () => {
      const d = await api("/auth/forgot/question", "POST", { userId });
      setQuestion(d.securityQuestion);
      setMode("reset");
    });
  };

  const reset = (e) => {
    e.preventDefault();
    run(async () => {
      await api("/auth/forgot/reset", "POST", { userId, answer, newPassword });
      setPassword("");
      setAnswer("");
      setNewPassword("");
      setMode("login");
      setInfo("Password changed. Please log in.");
    });
  };

  return (
    <div className="sg-login-shell">
      <aside className="sg-login-aside">
        <div className="sg-login-brand">
          <span className="sg-brand-badge" aria-hidden="true">
            <Icon name="dumbbell" size={22} />
          </span>
          <span className="sg-wordmark">Smart Gym</span>
        </div>

        <div className="sg-login-hero">
          <span className="sg-login-accent-line" aria-hidden="true" />
          <h1>Train smarter. Manage better.</h1>
          <p>Owner, Trainer &amp; Dietitian Portal</p>
        </div>

        <div className="sg-login-footer">Smart Gym Management System</div>
      </aside>

      <main className="sg-login-panel">
        {mode === "login" && (
          <form className="card" onSubmit={login}>
            <div className="sg-login-form-head">
              <h2>Sign in</h2>
              <p className="sg-login-subtitle">
                Enter your registered mobile number and password.
              </p>
            </div>
            {error && <p className="error">{error}</p>}
            {info && <p className="ok">{info}</p>}
            <label>
              Mobile Number (User ID)
              <input
                value={userId}
                onChange={(e) => setUserId(e.target.value)}
                placeholder="e.g. 9100000001"
                autoComplete="username"
                required
              />
            </label>
            <label>
              Password
              <div className="sg-password-field">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  className="sg-password-toggle"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  onClick={() => setShowPassword((v) => !v)}
                >
                  <Icon name={showPassword ? "eyeOff" : "eye"} size={18} />
                </button>
              </div>
            </label>
            <button disabled={busy} className="sg-login-submit">
              {busy ? "Logging in..." : "Login"}
            </button>
            <button
              type="button"
              className="sg-login-link"
              onClick={() => go("question")}
            >
              Forgot password?
            </button>
          </form>
        )}

        {mode === "question" && (
          <form className="card" onSubmit={getQuestion}>
            <h2>Forgot Password</h2>
            <p className="sg-login-subtitle">
              Enter your registered mobile number to retrieve your security question.
            </p>
            {error && <p className="error">{error}</p>}
            <label>
              Mobile Number
              <input
                value={userId}
                onChange={(e) => setUserId(e.target.value)}
                required
              />
            </label>
            <button disabled={busy}>Next</button>
            <button type="button" onClick={() => go("login")}>
              Back to login
            </button>
          </form>
        )}

        {mode === "reset" && (
          <form className="card" onSubmit={reset}>
            <h2>Forgot Password</h2>
            <p className="sg-login-subtitle">
              Answer your security question to set a new password.
            </p>
            {error && <p className="error">{error}</p>}
            <p>
              <b>{question}</b>
            </p>
            <label>
              Your Answer
              <input
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                required
              />
            </label>
            <label>
              New Password (min 6 characters)
              <input
                type="password"
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
              />
            </label>
            <button disabled={busy}>Change Password</button>
            <button type="button" onClick={() => go("login")}>
              Back to login
            </button>
          </form>
        )}
      </main>
    </div>
  );
}
