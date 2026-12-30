import { useState } from "react";
import { api } from "../api";
import Icon from "../design/Icon";
import loginHero from "../assets/login-hero.jpg";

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
      {/* Left Section: Clean Login Form */}
      <main className="sg-login-panel">
        <div className="sg-login-left-inner">
          <div className="sg-login-brand">
            <span className="sg-brand-badge" aria-hidden="true">
              <Icon name="dumbbell" size={20} />
            </span>
            <span className="sg-wordmark sg-wordmark--light">Smart Gym</span>
          </div>

          {mode === "login" && (
            <form className="sg-login-form" onSubmit={login}>
              <div className="sg-login-form-head">
                <h2>Welcome back</h2>
                <p className="sg-login-subtitle">
                  Sign in to the Owner, Trainer &amp; Dietitian portal.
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
            <form className="sg-login-form" onSubmit={getQuestion}>
              <div className="sg-login-form-head">
                <h2>Forgot password</h2>
                <p className="sg-login-subtitle">
                  Enter your registered mobile number to retrieve your security question.
                </p>
              </div>
              {error && <p className="error">{error}</p>}
              <label>
                Mobile Number
                <input
                  value={userId}
                  onChange={(e) => setUserId(e.target.value)}
                  placeholder="10-digit mobile number"
                  required
                />
              </label>
              <button disabled={busy} className="sg-login-submit">Next</button>
              <button
                type="button"
                className="sg-login-link"
                onClick={() => go("login")}
              >
                Back to login
              </button>
            </form>
          )}

          {mode === "reset" && (
            <form className="sg-login-form" onSubmit={reset}>
              <div className="sg-login-form-head">
                <h2>Reset password</h2>
                <p className="sg-login-subtitle">
                  Answer your security question to set a new password.
                </p>
              </div>
              {error && <p className="error">{error}</p>}
              <p className="sg-login-question">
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
              <button disabled={busy} className="sg-login-submit">Change Password</button>
              <button
                type="button"
                className="sg-login-link"
                onClick={() => go("login")}
              >
                Back to login
              </button>
            </form>
          )}

          <div className="sg-login-footer">Smart Gym Monitoring System</div>
        </div>
      </main>

      {/* Right Section: Original Generated Fitness Visual */}
      <aside className="sg-login-visual" aria-hidden="true">
        <div className="sg-login-image-frame">
          <img
            src={loginHero}
            alt="Modern commercial gym interior"
            className="sg-login-image"
          />
        </div>
      </aside>
    </div>
  );
}
