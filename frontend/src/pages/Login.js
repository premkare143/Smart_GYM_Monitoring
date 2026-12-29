import { useState } from "react";
import { api } from "../api";

export default function Login({ onLogin }) {
  const [mode, setMode] = useState("login"); // login | question | reset
  const [userId, setUserId] = useState("");
  const [password, setPassword] = useState("");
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
    <div className="center">
      <div className="sg-login-brand">
        <span className="sg-wordmark-mark" aria-hidden="true" />
        <span className="sg-wordmark">Smart Gym</span>
      </div>
      {mode === "login" && (
        <form className="card" onSubmit={login}>
          <h2>Smart Gym - Login</h2>
          {error && <p className="error">{error}</p>}
          {info && <p className="ok">{info}</p>}
          <label>Mobile Number (User ID)</label>
          <input
            value={userId}
            onChange={(e) => setUserId(e.target.value)}
            required
          />
          <label>Password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <button disabled={busy}>{busy ? "Logging in..." : "Login"}</button>
          <button type="button" onClick={() => go("question")}>
            Forgot password?
          </button>
        </form>
      )}

      {mode === "question" && (
        <form className="card" onSubmit={getQuestion}>
          <h2>Forgot Password</h2>
          {error && <p className="error">{error}</p>}
          <label>Mobile Number</label>
          <input
            value={userId}
            onChange={(e) => setUserId(e.target.value)}
            required
          />
          <button disabled={busy}>Next</button>
          <button type="button" onClick={() => go("login")}>
            Back to login
          </button>
        </form>
      )}

      {mode === "reset" && (
        <form className="card" onSubmit={reset}>
          <h2>Forgot Password</h2>
          {error && <p className="error">{error}</p>}
          <p>
            <b>{question}</b>
          </p>
          <label>Your Answer</label>
          <input
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            required
          />
          <label>New Password (min 6 characters)</label>
          <input
            type="password"
            minLength={6}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            required
          />
          <button disabled={busy}>Change Password</button>
          <button type="button" onClick={() => go("login")}>
            Back to login
          </button>
        </form>
      )}
    </div>
  );
}
