import { useCallback, useEffect, useState } from "react";
import { api } from "../api";

/**
 * Reusable Attendance & Streak panel for both Owner (read-only gym-wide)
 * and Trainer (own members + "Not trained in 3+ days" filter).
 */
export default function AttendancePanel({ role = "owner" }) {
  const isOwner = role === "owner";
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [risk, setRisk] = useState("");
  const [q, setQ] = useState("");
  const [onlyInactive3, setOnlyInactive3] = useState(false);
  const [data, setData] = useState(null);
  const [detail, setDetail] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const qs = new URLSearchParams({ month });
      if (isOwner) {
        if (risk) qs.set("risk", risk);
        if (q.trim()) qs.set("q", q.trim());
        const res = await api(`/adherence/owner/attendance/summary?${qs.toString()}`);
        setData(res);
      } else {
        const res = await api(`/adherence/trainer/members/attendance-summary?${qs.toString()}`);
        setData(res);
      }
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [isOwner, month, risk, q]);

  useEffect(() => {
    load();
  }, [load]);

  const openMemberCalendar = async (memberId) => {
    setError("");
    try {
      const path = isOwner
        ? `/adherence/owner/members/${memberId}/attendance?month=${month}`
        : `/adherence/trainer/members/${memberId}/attendance?month=${month}`;
      const res = await api(path);
      setDetail(res);
    } catch (e) {
      setError(e.message);
    }
  };

  const downloadCsv = () => {
    const token = localStorage.getItem("token");
    const qs = new URLSearchParams({ month, format: "csv" });
    if (risk) qs.set("risk", risk);
    if (q.trim()) qs.set("q", q.trim());
    fetch(`/api/adherence/owner/attendance/summary?${qs.toString()}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => r.blob())
      .then((blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `attendance_${month}.csv`;
        a.click();
        URL.revokeObjectURL(url);
      })
      .catch((e) => setError(e.message));
  };

  const rows = (data?.members || []).filter((m) =>
    !isOwner && onlyInactive3 ? m.notTrained3Days : true
  );

  return (
    <div>
      {error && <p className="error">{error}</p>}

      {isOwner && data?.cards && (
        <div className="stats">
          <div className="card">
            <div className="sg-stat-label">Trained Today</div>
            <div className="sg-stat-value">{data.cards.trainedToday}</div>
          </div>
          <div className="card">
            <div className="sg-stat-label">Average Attendance</div>
            <div className="sg-stat-value">{data.cards.avgAttendancePct}%</div>
          </div>
          <div className="card">
            <div className="sg-stat-label">Active Streaks</div>
            <div className="sg-stat-value">{data.cards.activeStreaks}</div>
          </div>
          <div className="card">
            <div className="sg-stat-label">Broken Streaks</div>
            <div className="sg-stat-value">{data.cards.brokenStreaks}</div>
          </div>
        </div>
      )}

      <div className="card">
        <div className="sg-row-between sg-mb-3">
          <h3>{isOwner ? "Gym Attendance & Streaks" : "Member Attendance & Streaks"}</h3>
          <div className="sg-row">
            <input
              type="month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              style={{ width: 165 }}
            />
            {isOwner && (
              <>
                <select
                  value={risk}
                  onChange={(e) => setRisk(e.target.value)}
                  style={{ width: 160 }}
                >
                  <option value="">All risk levels</option>
                  <option value="On track">On track</option>
                  <option value="Needs attention">Needs attention</option>
                  <option value="At risk">At risk</option>
                </select>
                <input
                  placeholder="Search member..."
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  style={{ width: 180 }}
                />
                <button type="button" onClick={downloadCsv}>
                  Export CSV
                </button>
              </>
            )}
            {!isOwner && (
              <label style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <input
                  type="checkbox"
                  checked={onlyInactive3}
                  onChange={(e) => setOnlyInactive3(e.target.checked)}
                />
                Not trained in 3+ days
              </label>
            )}
          </div>
        </div>

        <div className="sg-table-wrap">
          <table>
            <thead>
              <tr>
                <th>Member</th>
                {isOwner && <th>Trainer</th>}
                <th>Current streak</th>
                <th>Longest</th>
                <th>Days attended</th>
                <th>Attendance %</th>
                <th>Last workout</th>
                {isOwner && <th>Status</th>}
                <th>Calendar</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr>
                  <td colSpan={isOwner ? 9 : 7} className="sg-empty">
                    Loading...
                  </td>
                </tr>
              )}
              {!loading && rows.length === 0 && (
                <tr>
                  <td colSpan={isOwner ? 9 : 7} className="sg-empty">
                    No members found for this filter.
                  </td>
                </tr>
              )}
              {!loading &&
                rows.map((m) => (
                  <tr key={m.memberId}>
                    <td>
                      <strong>{m.name}</strong>
                      <div className="sg-small sg-muted sg-mono">{m.userId}</div>
                    </td>
                    {isOwner && <td>{m.trainer}</td>}
                    <td>{m.currentStreak} days</td>
                    <td>{m.longestStreak} days</td>
                    <td>
                      {m.daysAttendedThisMonth} / {m.plannedWorkoutDaysThisMonth}
                    </td>
                    <td>{m.attendancePctThisMonth}%</td>
                    <td>{m.lastWorkoutDate || "-"}</td>
                    {isOwner && (
                      <td>
                        <span
                          className={`badge ${
                            m.risk === "On track"
                              ? "active"
                              : m.risk === "At risk"
                              ? "rejected"
                              : "pending"
                          }`}
                        >
                          {m.risk}
                        </span>
                      </td>
                    )}
                    <td>
                      <button
                        type="button"
                        onClick={() => openMemberCalendar(m.memberId)}
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>

      {isOwner && (data?.topStreaks?.length > 0 || data?.brokenList?.length > 0) && (
        <div className="grid">
          <div className="card">
            <h4>Top Streaks</h4>
            {(data?.topStreaks || []).map((m) => (
              <div key={m.memberId} className="sg-row-between" style={{ padding: "6px 0" }}>
                <span>{m.name}</span>
                <strong>{m.currentStreak} days</strong>
              </div>
            ))}
          </div>
          <div className="card">
            <h4>Broken Streaks</h4>
            {(data?.brokenList || []).length === 0 ? (
              <p className="sg-muted sg-small">No broken streaks.</p>
            ) : (
              data.brokenList.map((m) => (
                <div key={m.memberId} className="sg-row-between" style={{ padding: "6px 0" }}>
                  <span>{m.name}</span>
                  <span className="badge rejected">0 days (best {m.longestStreak})</span>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {detail && (
        <div className="modal-overlay" onClick={() => setDetail(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>
                {detail.member?.name} — Attendance ({detail.attendance?.month})
              </h3>
              <button onClick={() => setDetail(null)}>Close</button>
            </div>
            <div className="sg-row sg-mb-3">
              <span className="badge active">
                Current: {detail.streak?.currentStreak || 0} days
              </span>
              <span className="badge">Longest: {detail.streak?.longestStreak || 0} days</span>
              <span className="badge">
                Attendance: {detail.attendance?.attendancePct || 0}%
              </span>
            </div>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(7, 1fr)",
                gap: 6,
                marginBottom: 16,
              }}
            >
              {(detail.attendance?.calendar || []).map((d) => (
                <div
                  key={d.date}
                  title={`${d.date} (${d.dayName}): ${d.state}`}
                  className={`badge ${
                    d.state === "done"
                      ? "active"
                      : d.state === "missed"
                      ? "rejected"
                      : d.state === "shield"
                      ? "open"
                      : ""
                  }`}
                  style={{ justifyContent: "center", padding: "8px 4px" }}
                >
                  {d.date.slice(8)}
                </div>
              ))}
            </div>
            <h4>Last 30 Days</h4>
            <div className="sg-table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Day</th>
                    <th>Focus</th>
                    <th>Exercises</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {(detail.last30Logs || []).map((l) => (
                    <tr key={l._id}>
                      <td>{l.date}</td>
                      <td>{l.dayName}</td>
                      <td>{l.focus || "-"}</td>
                      <td>
                        {l.exercisesDone}/{l.exercisesTotal}
                      </td>
                      <td>
                        <span className={`badge ${l.completed ? "active" : l.shieldUsed ? "open" : "rejected"}`}>
                          {l.completed ? "Done" : l.shieldUsed ? "Shield" : "Missed"}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {(detail.last30Logs || []).length === 0 && (
                    <tr>
                      <td colSpan={5} className="sg-empty">
                        No workout logs yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
