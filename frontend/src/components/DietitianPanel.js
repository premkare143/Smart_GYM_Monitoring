import React, { useEffect, useState } from "react";
import { api } from "../api";

export default function DietitianPanel({ role = "dietitian", initialMemberId = null }) {
  const isDietitian = role === "dietitian";
  const [members, setMembers] = useState([]);
  const [selectedId, setSelectedId] = useState(initialMemberId);
  const [overview, setOverview] = useState(null);
  const [draft, setDraft] = useState(null);
  const [supDraft, setSupDraft] = useState(null);
  const [memberTab, setMemberTab] = useState("plans");
  const [viewPlan, setViewPlan] = useState(null);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const loadMembers = async () => {
    try {
      const data = await api("/diet-plans/my-members");
      setMembers(data.members || []);
    } catch (e) {
      setErr(e.message);
    }
  };

  const loadOverview = async (memberId) => {
    if (!memberId) return;
    setErr("");
    try {
      const data = await api(`/diet-plans/member/${memberId}/overview`);
      setOverview(data);
      setDraft(data.currentDraft || null);
      setSupDraft(data.currentSupplementDraft || null);
    } catch (e) {
      setErr(e.message);
    }
  };

  useEffect(() => {
    if (!initialMemberId) loadMembers();
  }, [initialMemberId]);

  useEffect(() => {
    if (selectedId) loadOverview(selectedId);
  }, [selectedId]);

  const handleGenerate = async () => {
    setBusy(true);
    setErr("");
    setMsg("");
    try {
      const data = await api(`/diet-plans/member/${selectedId}/generate`, "POST", {});
      setDraft(data.plan);
      setMsg("New diet draft generated.");
      await loadOverview(selectedId);
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  };

  const handleItemChange = (dIdx, mIdx, iIdx, field, value) => {
    const next = JSON.parse(JSON.stringify(draft));
    const item = next.days[dIdx].meals[mIdx].items[iIdx];
    item[field] = ["food", "unit"].includes(field) ? value : Number(value || 0);
    setDraft(next);
  };

  const handleSaveDraft = async () => {
    if (!draft?._id) return;
    setBusy(true);
    setErr("");
    setMsg("");
    try {
      const data = await api(`/diet-plans/${draft._id}`, "PUT", { days: draft.days, notes: draft.notes });
      setDraft(data.plan);
      setMsg("Diet draft saved.");
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  };

  const handleApprove = async () => {
    if (!draft?._id) return;
    setBusy(true);
    setErr("");
    setMsg("");
    try {
      await api(`/diet-plans/${draft._id}/approve`, "PUT", {});
      setMsg("Diet plan approved and activated.");
      setDraft(null);
      await loadOverview(selectedId);
      if (!initialMemberId) await loadMembers();
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  };

  // ── Supplement suggestion draft handlers (N1) ───────────────────────────────
  const handleGenerateSupplements = async () => {
    setBusy(true);
    setErr("");
    setMsg("");
    try {
      const data = await api(`/diet-plans/member/${selectedId}/supplements/generate`, "POST", {});
      setSupDraft(data.suggestion);
      setMsg(data.suggestion?.consultDoctor ? "Consult-doctor result generated." : "Supplement draft generated.");
      await loadOverview(selectedId);
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  };

  const handleSupItemChange = (idx, field, value) => {
    const next = JSON.parse(JSON.stringify(supDraft));
    next.items[idx][field] = value;
    setSupDraft(next);
  };

  const handleRemoveSupItem = (idx) => {
    const next = JSON.parse(JSON.stringify(supDraft));
    next.items.splice(idx, 1);
    setSupDraft(next);
  };

  const handleSaveSupDraft = async () => {
    if (!supDraft?._id) return;
    setBusy(true);
    setErr("");
    setMsg("");
    try {
      const data = await api(`/diet-plans/supplements/${supDraft._id}`, "PUT", {
        items: supDraft.items,
        note: supDraft.note || "",
      });
      setSupDraft(data.suggestion);
      setMsg("Supplement draft saved.");
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  };

  const handleApproveSupDraft = async () => {
    if (!supDraft?._id) return;
    setBusy(true);
    setErr("");
    setMsg("");
    try {
      await api(`/diet-plans/supplements/${supDraft._id}/approve`, "PUT", {});
      setMsg("Supplement suggestions approved.");
      setSupDraft(null);
      await loadOverview(selectedId);
      if (!initialMemberId) await loadMembers();
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  };

  const grouped = { Morning: [], Evening: [], Other: [] };
  for (const m of members) {
    const sp = (m.shiftPeriod || "").toLowerCase();
    if (sp.includes("morning")) grouped.Morning.push(m);
    else if (sp.includes("evening")) grouped.Evening.push(m);
    else grouped.Other.push(m);
  }

  const hasOpenReq = Boolean(overview?.openRequest);
  const hasOpenSupReq = Boolean(overview?.openSupplementRequest);

  return (
    <div style={{ padding: 12 }}>
      <h3>{isDietitian ? "Dietitian Dashboard — Diet & Supplements" : "Member Diet Plans & Supplements (Read-Only)"}</h3>
      {err && <div style={{ color: "red", marginBottom: 8 }}>{err}</div>}
      {msg && <div style={{ color: "green", marginBottom: 8 }}>{msg}</div>}

      {!initialMemberId && (
        <div style={{ marginBottom: 16 }}>
          {Object.entries(grouped).map(([shift, list]) =>
            list.length === 0 ? null : (
              <div key={shift} style={{ marginBottom: 10 }}>
                <strong>{shift} Shift</strong>
                <table border="1" cellPadding="6" style={{ borderCollapse: "collapse", width: "100%", marginTop: 4 }}>
                  <thead>
                    <tr>
                      <th>Member</th>
                      <th>User ID</th>
                      <th>Diet Request</th>
                      <th>Supplements Request</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {list.map((m) => (
                      <tr key={m._id}>
                        <td>{m.name} {m.surname}</td>
                        <td>{m.userId}</td>
                        <td>
                          {m.openDietRequest
                            ? `Diet requested (${new Date(m.openDietRequest.createdAt).toLocaleDateString()})`
                            : "No open request"}
                        </td>
                        <td>
                          {m.openSupplementRequest
                            ? `Supplements requested (${new Date(m.openSupplementRequest.createdAt).toLocaleDateString()})`
                            : "No open request"}
                        </td>
                        <td>
                          <button onClick={() => setSelectedId(m._id)}>Open</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          )}
        </div>
      )}

      {overview && (
        <div style={{ border: "1px solid #ccc", padding: 12 }}>
          <h4>
            {overview.member?.name} {overview.member?.surname} ({overview.member?.userId})
          </h4>
          <p>
            Based on health record v{overview.healthRecordVersion} · Goal: {overview.snapshot?.goal} · Diet:{" "}
            {overview.snapshot?.dietPreference} · Allergies:{" "}
            {(overview.snapshot?.allergies || []).length ? overview.snapshot.allergies.join(", ") : "None"}
          </p>

          <div style={{ display: "flex", gap: 6, margin: "10px 0", borderBottom: "1px solid #ddd", paddingBottom: 8 }}>
            {[
              ["plans", "Plans (Diet & Supplements)"],
              ["health", `Health History (${(overview.healthHistory || []).length})`],
              ["progress", "Progress & Reports"],
              ["previous", `Previous records (${(overview.handovers || []).length})`],
            ].map(([k, label]) => (
              <button
                key={k}
                className={memberTab === k ? "active" : ""}
                onClick={() => setMemberTab(k)}
              >
                {label}
              </button>
            ))}
          </div>

          {memberTab === "health" && (
            <div style={{ marginBottom: 14 }}>
              <h4>Health Record History (Read-Only)</h4>
              {(overview.healthHistory || []).length === 0 ? (
                <p>No health records yet.</p>
              ) : (
                (overview.healthHistory || []).map((hr) => (
                  <div key={hr._id} style={{ border: "1px solid #ddd", padding: 8, marginBottom: 6, fontSize: 13 }}>
                    <b>v{hr.version} {hr.isCurrent ? "(Current)" : ""}</b> · {hr.createdAt ? new Date(hr.createdAt).toLocaleDateString() : "-"} · {hr.heightCm} cm / {hr.weightKg} kg · Goal: {hr.goal} · Diet: {hr.dietPreference} · Allergies: {(hr.allergies || []).join(", ") || "None"}
                    {hr.reason && <div style={{ color: "#555" }}>Reason: {hr.reason}</div>}
                  </div>
                ))
              )}
            </div>
          )}

          {memberTab === "progress" && (
            <div style={{ marginBottom: 14 }}>
              <h4>Diet Check-ins ({(overview.dietLogs || []).length}) · Weight Logs ({(overview.weights || []).length}) · Weekly Reports ({(overview.adherenceReports || []).length})</h4>
              {(overview.weights || []).length > 0 && (
                <p style={{ fontSize: 13 }}>
                  Recent weights: {overview.weights.map((w) => `${w.date}: ${w.weightKg} kg`).join(" | ")}
                </p>
              )}
              {(overview.adherenceReports || []).map((r) => (
                <div key={r._id} style={{ border: "1px solid #ddd", padding: 8, marginBottom: 6, fontSize: 13 }}>
                  <b>Week {r.weekStart} to {r.weekEnd}</b> — Diet: {r.dietAdherencePct ?? "N/A"}% ({r.dietRisk}) · {r.summaryText}
                </div>
              ))}
              {(overview.dietLogs || []).length === 0 && (overview.adherenceReports || []).length === 0 && (
                <p>No progress records yet.</p>
              )}
            </div>
          )}

          {memberTab === "previous" && (
            <div style={{ marginBottom: 14 }}>
              <h4>Previous records (read-only copy)</h4>
              {(overview.handovers || []).length === 0 ? (
                <p>No earlier staff records. This member has always been with you.</p>
              ) : (
                (overview.handovers || []).map((h) => (
                  <div key={h._id} style={{ border: "1px solid #bbb", padding: 10, marginBottom: 8, background: "#fafafa", fontSize: 13 }}>
                    <b>Copy from {h.fromStaffId?.name} {h.fromStaffId?.surname}, up to {h.asOfDate ? new Date(h.asOfDate).toLocaleDateString() : "-"}</b>
                    <div>Reason: {h.reason || "-"}</div>
                    <div>Diet plans in copy: {(h.content?.dietPlans || []).length} · Supplement lists: {(h.content?.supplements || []).length} · Health versions: {(h.content?.healthHistory || []).length}</div>
                  </div>
                ))
              )}
            </div>
          )}

          {memberTab === "plans" && (
            <>
          {/* Diet Request Status */}
          {overview.openRequest ? (
            <p style={{ color: "#155724" }}>
              <strong>Diet requested</strong> ({new Date(overview.openRequest.createdAt).toLocaleDateString()})
              {overview.openRequest.note ? ` — Note: ${overview.openRequest.note}` : ""}
            </p>
          ) : (
            <p style={{ color: "#856404" }}>
              No diet request from this member. The member must send a request first.
            </p>
          )}

          {isDietitian && (
            <div style={{ margin: "12px 0" }}>
              <button disabled={busy || !hasOpenReq} onClick={handleGenerate}>
                Generate New Diet Plan
              </button>{" "}
              {draft && (
                <>
                  <button disabled={busy || !hasOpenReq} onClick={handleSaveDraft}>
                    Save Diet Draft
                  </button>{" "}
                  <button disabled={busy || !hasOpenReq} onClick={handleApprove}>
                    Approve Diet Plan
                  </button>
                </>
              )}
            </div>
          )}

          {isDietitian && (
            <div style={{ border: "1px solid #999", padding: 10, marginBottom: 14 }}>
              <h4>Current diet draft</h4>
              {!draft ? (
                <p>
                  {hasOpenReq
                    ? "No draft yet. Click Generate New Diet Plan."
                    : "Locked. The member must send a new request to change this plan."}
                </p>
              ) : (
                <div>
                  <p>
                    Source: {draft.source} · Diet: {draft.dietPreference} · Targets: {draft.targets?.dailyCalories} kcal |
                    P {draft.targets?.dailyProteinG}g · C {draft.targets?.dailyCarbsG}g · F {draft.targets?.dailyFatG}g
                  </p>
                  {draft.varietyNote && <p style={{ color: "#856404" }}>{draft.varietyNote}</p>}
                  {(draft.days || []).map((day, dIdx) => (
                    <div key={day.day} style={{ marginBottom: 10, borderTop: "1px solid #ddd", paddingTop: 6 }}>
                      <strong>
                        {day.day} — {day.totalCalories} kcal (P {day.totalProteinG}g / C {day.totalCarbsG}g / F{" "}
                        {day.totalFatG}g)
                      </strong>
                      {(day.meals || []).map((meal, mIdx) => (
                        <div key={meal.mealName} style={{ marginLeft: 12, marginTop: 4 }}>
                          <em>
                            {meal.mealName} ({meal.mealTime}) — {meal.totalCalories} kcal
                          </em>
                          {(meal.items || []).map((it, iIdx) => (
                            <div key={iIdx} style={{ display: "flex", gap: 6, marginTop: 2 }}>
                              <input
                                value={it.food}
                                onChange={(e) => handleItemChange(dIdx, mIdx, iIdx, "food", e.target.value)}
                                style={{ width: 220 }}
                              />
                              <input
                                type="number"
                                value={it.quantityGrams || 0}
                                onChange={(e) => handleItemChange(dIdx, mIdx, iIdx, "quantityGrams", e.target.value)}
                                style={{ width: 70 }}
                              />
                              <span>g</span>
                              <span>
                                ({it.calories} kcal, P {it.proteinG}g, C {it.carbsG}g, F {it.fatG}g)
                              </span>
                            </div>
                          ))}
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ── Supplement Suggestions (Draft) Panel (N1) ── */}
          {isDietitian && (
            <div style={{ border: "1px solid #555", padding: 10, marginBottom: 14, background: "#fafafa" }}>
              <h4>Supplement suggestions (draft)</h4>
              {overview.openSupplementRequest ? (
                <p style={{ color: "#155724" }}>
                  <strong>Supplements requested</strong> ({new Date(overview.openSupplementRequest.createdAt).toLocaleDateString()})
                  {overview.openSupplementRequest.medicationFlag ? " · On medication: YES" : ""}
                  {overview.openSupplementRequest.pregnantOrBreastfeeding === "yes" ? " · Pregnant/Breastfeeding: YES" : ""}
                  {overview.openSupplementRequest.note ? ` — Note: ${overview.openSupplementRequest.note}` : ""}
                </p>
              ) : (
                <p style={{ color: "#856404" }}>
                  No supplement request from this member. The member must send a request first.
                </p>
              )}

              <div style={{ margin: "8px 0" }}>
                <button disabled={busy || !hasOpenSupReq} onClick={handleGenerateSupplements}>
                  Generate Supplements
                </button>{" "}
                {supDraft && (
                  <>
                    <button disabled={busy || !hasOpenSupReq} onClick={handleSaveSupDraft}>
                      Save Supplement Draft
                    </button>{" "}
                    <button disabled={busy || !hasOpenSupReq} onClick={handleApproveSupDraft}>
                      Approve Supplements
                    </button>
                  </>
                )}
              </div>

              {supDraft && (
                <div>
                  {supDraft.consultDoctor && (
                    <p style={{ color: "red", fontWeight: "bold" }}>
                      {supDraft.doctorMessage || "Please consult your doctor or dietitian before taking supplements."}
                    </p>
                  )}
                  {(supDraft.items || []).map((it, idx) => (
                    <div key={it.id || idx} style={{ borderTop: "1px solid #ddd", padding: "6px 0" }}>
                      <strong>{it.name}</strong> — {it.reason}
                      <div style={{ display: "flex", gap: 6, marginTop: 4, alignItems: "center" }}>
                        <label>Dose:</label>
                        <input
                          value={it.doseRange || ""}
                          onChange={(e) => handleSupItemChange(idx, "doseRange", e.target.value)}
                          style={{ width: 220 }}
                        />
                        <button onClick={() => handleRemoveSupItem(idx)}>Remove</button>
                      </div>
                    </div>
                  ))}
                  <div style={{ marginTop: 8 }}>
                    <label>Dietitian note: </label>
                    <input
                      value={supDraft.note || ""}
                      onChange={(e) => setSupDraft({ ...supDraft, note: e.target.value })}
                      style={{ width: 320 }}
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          <div style={{ marginBottom: 14 }}>
            <h4>Approved Diet Plan History ({(overview.approvedHistory || []).length})</h4>
            {(overview.approvedHistory || []).length === 0 ? (
              <p>No approved diet plans yet.</p>
            ) : (
              overview.approvedHistory.map((p) => (
                <div key={p._id} style={{ border: "1px solid #ddd", padding: 8, marginBottom: 6 }}>
                  <strong>
                    v{p.version} — {p.status.toUpperCase()} {p.isActive ? "(Active)" : ""}
                  </strong>{" "}
                  · {p.targets?.dailyCalories} kcal · Source: {p.source} · Health v{p.healthRecordVersion}{" "}
                  <button onClick={() => setViewPlan(viewPlan?._id === p._id ? null : p)}>
                    {viewPlan?._id === p._id ? "Hide" : "View 7-day plan"}
                  </button>
                  {viewPlan?._id === p._id && (
                    <div style={{ marginTop: 8, background: "#f8f9fa", padding: 8, fontSize: 13 }}>
                      <p>Diet: {p.dietPreference} · Allergies applied: {(p.allergensApplied || []).join(", ") || "None"}</p>
                      {(p.days || []).map((d) => (
                        <div key={d.day} style={{ marginBottom: 6 }}>
                          <b>{d.day} — {d.totalCalories} kcal (P {d.totalProteinG}g / C {d.totalCarbsG}g / F {d.totalFatG}g)</b>
                          {(d.meals || []).map((m) => (
                            <div key={m.mealName} style={{ marginLeft: 10 }}>
                              <em>{m.mealName}:</em> {(m.items || []).map((it) => `${it.food} (${it.quantityGrams}g, ${it.calories} kcal)`).join("; ")}
                            </div>
                          ))}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>

          <div>
            <h4>Approved Supplement Suggestions History ({(overview.supplements || []).length})</h4>
            {(overview.supplements || []).length === 0 ? (
              <p>No approved supplement suggestions yet.</p>
            ) : (
              overview.supplements.map((s) => (
                <div key={s._id} style={{ border: "1px solid #ddd", padding: 8, marginBottom: 6 }}>
                  <strong>{s.status} — {new Date(s.approvedAt || s.createdAt).toLocaleString()}</strong> (Health v{s.healthRecordVersion})
                  {s.consultDoctor && <p style={{ color: "red" }}>{s.doctorMessage}</p>}
                  <ul>
                    {(s.items || []).map((it) => (
                      <li key={it.id || it.name}>
                        <strong>{it.name}</strong>: {it.reason} — {it.doseRange} ({it.whenToTake})
                      </li>
                    ))}
                  </ul>
                </div>
              ))
            )}
          </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
