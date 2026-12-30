import { useCallback, useEffect, useState } from "react";
import { api } from "../api";

/**
 * Progressive Overload panel:
 * - Owner: read-only gym-wide overview + member progression timeline modal.
 * - Trainer: manage Auto progression toggle, Hold/Unhold exercises, Revert plan version.
 */
export default function ProgressionPanel({ role = "owner", memberId = null }) {
  const isOwner = role === "owner";
  const [summary, setSummary] = useState(null);
  const [detail, setDetail] = useState(null);
  const [error, setError] = useState("");
  const [msg, setMsg] = useState("");

  const loadSummary = useCallback(async () => {
    if (!isOwner) return;
    try {
      const res = await api("/progression/owner/progression/summary");
      setSummary(res);
    } catch (e) {
      setError(e.message);
    }
  }, [isOwner]);

  const loadDetail = useCallback(async (id) => {
    if (!id) return;
    setError("");
    try {
      const path = isOwner
        ? `/progression/owner/members/${id}/progression-events`
        : `/progression/trainer/members/${id}/progression-events`;
      const res = await api(path);
      setDetail({ memberId: id, ...res });
    } catch (e) {
      setError(e.message);
    }
  }, [isOwner]);

  useEffect(() => {
    if (isOwner) loadSummary();
    if (memberId) loadDetail(memberId);
  }, [isOwner, memberId, loadSummary, loadDetail]);

  const toggleAuto = async (id, enabled) => {
    setError("");
    setMsg("");
    try {
      await api(`/progression/trainer/members/${id}/progression-settings`, "PUT", {
        autoProgression: enabled,
      });
      setMsg(`Auto progression turned ${enabled ? "ON" : "OFF"}.`);
      loadDetail(id);
    } catch (e) {
      setError(e.message);
    }
  };

  const toggleHold = async (id, exerciseId, hold) => {
    setError("");
    setMsg("");
    try {
      await api(`/progression/trainer/members/${id}/progression/hold`, "POST", {
        exerciseId,
        hold,
      });
      setMsg(hold ? "Exercise held." : "Exercise resumed.");
      loadDetail(id);
    } catch (e) {
      setError(e.message);
    }
  };

  const revertPlan = async (id) => {
    if (!window.confirm("Revert to the previous approved workout plan version?")) return;
    setError("");
    setMsg("");
    try {
      const res = await api(`/progression/trainer/members/${id}/progression/revert`, "POST", {});
      setMsg(res.message || "Reverted plan.");
      loadDetail(id);
    } catch (e) {
      setError(e.message);
    }
  };

  const heldSet = new Set(detail?.settings?.heldExercises || []);

  return (
    <div>
      {error && <p className="error">{error}</p>}
      {msg && <p className="ok">{msg}</p>}

      {isOwner && summary && (
        <>
          <div className="stats">
            <div className="card">
              <div className="sg-stat-label">Members Progressing</div>
              <div className="sg-stat-value">{summary.cards?.progressing || 0}</div>
            </div>
            <div className="card">
              <div className="sg-stat-label">Members with Held Exercises</div>
              <div className="sg-stat-value">{summary.cards?.held || 0}</div>
            </div>
            <div className="card">
              <div className="sg-stat-label">Members with Maxed Exercises</div>
              <div className="sg-stat-value">{summary.cards?.maxed || 0}</div>
            </div>
          </div>

          <div className="card">
            <div className="sg-row-between sg-mb-3">
              <h3>Progression Overview (Read-Only)</h3>
            </div>
            <div className="sg-table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Member</th>
                    <th>Trainer</th>
                    <th>Auto progression</th>
                    <th>Changes</th>
                    <th>Held</th>
                    <th>Maxed</th>
                    <th>Last update</th>
                    <th>Timeline</th>
                  </tr>
                </thead>
                <tbody>
                  {(summary.members || []).map((m) => (
                    <tr key={m.memberId}>
                      <td>
                        <strong>{m.name}</strong>
                        <div className="sg-small sg-muted sg-mono">{m.userId}</div>
                      </td>
                      <td>{m.trainer}</td>
                      <td>
                        <span className={`badge ${m.autoProgression ? "active" : ""}`}>
                          {m.autoProgression ? "On" : "Off"}
                        </span>
                      </td>
                      <td>{m.changeCount}</td>
                      <td>{m.heldCount}</td>
                      <td>{m.hasMaxed ? <span className="badge pending">Maxed</span> : "-"}</td>
                      <td>{m.lastEventDate || "-"}</td>
                      <td>
                        <button type="button" onClick={() => loadDetail(m.memberId)}>
                          View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {detail && (
        <div className="card">
          <div className="sg-row-between sg-mb-3">
            <h3>
              Progression Timeline {isOwner ? "(Read-Only)" : ""}
            </h3>
            {!isOwner && (
              <div className="sg-row">
                <label style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                  <input
                    type="checkbox"
                    checked={Boolean(detail.settings?.autoProgression ?? true)}
                    onChange={(e) => toggleAuto(detail.memberId, e.target.checked)}
                  />
                  Auto progression
                </label>
                {detail.activePlan?.previousPlanRef && (
                  <button type="button" onClick={() => revertPlan(detail.memberId)}>
                    Revert to previous version
                  </button>
                )}
              </div>
            )}
          </div>

          {detail.activePlan && !isOwner && (
            <div className="sg-table-wrap sg-mb-3">
              <table>
                <thead>
                  <tr>
                    <th>Day</th>
                    <th>Exercise</th>
                    <th>Sets × Reps</th>
                    <th>Rest</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {(detail.activePlan.weeklyPlan || []).flatMap((day) =>
                    (day.exercises || []).map((ex) => {
                      const exId = ex.exerciseId || ex.name;
                      const isHeld = heldSet.has(exId);
                      return (
                        <tr key={`${day.day}-${exId}`}>
                          <td>{day.day}</td>
                          <td>{ex.name}</td>
                          <td>
                            {ex.sets} × {ex.reps}
                          </td>
                          <td>{ex.restSeconds || 60}s</td>
                          <td>
                            <span className={`badge ${isHeld ? "pending" : "active"}`}>
                              {isHeld ? "Held" : "Progressing"}
                            </span>
                          </td>
                          <td>
                            <button
                              type="button"
                              onClick={() => toggleHold(detail.memberId, exId, !isHeld)}
                            >
                              {isHeld ? "Resume" : "Hold"}
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          )}

          <h4>Events History</h4>
          <div className="sg-table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Exercise</th>
                  <th>Change</th>
                  <th>Rule / Reason</th>
                </tr>
              </thead>
              <tbody>
                {(detail.events || []).map((ev) => (
                  <tr key={ev._id}>
                    <td>{ev.date}</td>
                    <td>{ev.exerciseName}</td>
                    <td>
                      {ev.field}: {String(ev.before)} → {String(ev.after)}
                    </td>
                    <td>{ev.rule}</td>
                  </tr>
                ))}
                {(detail.events || []).length === 0 && (
                  <tr>
                    <td colSpan={4} className="sg-empty">
                      No progression events yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
