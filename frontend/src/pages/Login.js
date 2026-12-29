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
          <h1>Manage training, nutrition, and members in one workspace.</h1>
          <p>
            Portal for gym owners, trainers, and dietitians to oversee daily
            operations, approve plans, and track memberships.
          </p>

          <div className="sg-login-points">
            <div className="sg-login-point">
              <span className="sg-login-point-icon" aria-hidden="true">
                <Icon name="dumbbell" size={18} />
              </span>
              <div>
                <strong>Workout Plans</strong>
                Review drafts, respect injuries, and approve weekly routines.
              </div>
            </div>
            <div className="sg-login-point">
              <span className="sg-login-point-icon" aria-hidden="true">
                <Icon name="nutrition" size={18} />
              </span>
              <div>
                <strong>Diet & Supplements</strong>
                Allergy-safe nutrition plans and dietitian-reviewed guidance.
              </div>
            </div>
            <div className="sg-login-point">
              <span className="sg-login-point-icon" aria-hidden="true">
                <Icon name="shield" size={18} />
              </span>
              <div>
                <strong>Role-Based Operations</strong>
                Change approvals, slot bookings, handovers, and payment records.
              </div>
            </div>
          </div>
        </div>

        <div className="sg-login-footer">Smart Gym Management System</div>
      </aside>

      <main className="sg-login-panel">
        {mode === "login" && (
          <form className="card" onSubmit={login}>
            <h2>Smart Gym - Login</h2>
            <p className="sg-login-subtitle">
              Sign in with your registered mobile number and password.
            </p>
            {error && <p className="error">{error}</p>}
            {info && <p className="ok">{info}</p>}
            <label>
              Mobile Number (User ID)
              <input
                value={userId}
                onChange={(e) => setUserId(e.target.value)}
                required
              />
            </label>
            <label>
              Password
              <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  style={{ paddingRight: 42 }}
                />
                <button
                  type="button"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  onClick={() => setShowPassword((v) => !v)}
                  style={{
                    position: "absolute",
                    right: 4,
                    background: "transparent",
                    border: "none",
                    padding: 6,
                    color: "var(--color-text-muted)",
                    width: "auto",
                    minHeight: "auto",
                    marginTop: 0,
                  }}
                >
                  <Icon name={showPassword ? "eye" : "lock"} size={18} />
                </button>
              </div>
            </label>
            <button disabled={busy}>{busy ? "Logging in..." : "Login"}</button>
            <button type="button" onClick={() => go("question")}>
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
