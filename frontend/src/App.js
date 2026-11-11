import { useEffect, useState } from "react";
import "./App.css";
import { api, getToken, setToken } from "./api";
import Login from "./pages/Login";
import OwnerDashboard from "./pages/OwnerDashboard";
import StaffDashboard from "./pages/StaffDashboard";

export default function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(!!getToken());

  // Restore session from saved token
  useEffect(() => {
    if (!getToken()) return;
    api("/auth/me")
      .then((d) => setUser(d.user))
      .catch(() => setToken(null))
      .finally(() => setLoading(false));
  }, []);

  const logout = async () => {
    try {
      await api("/auth/logout", "POST");
    } catch (e) {
      /* ignore */
    }
    setToken(null);
    setUser(null);
  };

  if (loading) return <p className="center">Loading...</p>;
  if (!user)
    return (
      <Login
        onLogin={(token, u) => {
          setToken(token);
          setUser(u);
        }}
      />
    );
  if (user.role === "owner")
    return <OwnerDashboard user={user} onLogout={logout} />;
  if (user.role === "member")
    return (
      <div className="center">
        <p>The Member app is not available yet.</p>
        <button onClick={logout}>Logout</button>
      </div>
    );
  return (
    <StaffDashboard user={user} onUserChange={setUser} onLogout={logout} />
  );
}
