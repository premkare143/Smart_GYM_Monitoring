import { useCallback, useEffect, useState } from "react";
import { api, viewFileBlob } from "../api";
import PaymentsPanel from "../components/PaymentsPanel";
import AttendancePanel from "../components/AttendancePanel";
import ProgressionPanel from "../components/ProgressionPanel";
import Icon from "../design/Icon";

const OWNER_TAB_ICONS = {
  dashboard: "dashboard",
  trainer: "dumbbell",
  dietitian: "nutrition",
  member: "users",
  attendance: "calendar",
  progression: "activity",
  change_requests: "clipboardList",
  reassignments: "repeat",
  plans: "fileText",
  handovers: "history",
  time_slots: "clock",
  payments: "creditCard",
};

const QUESTIONS = [
  "What is your mother's maiden name?",
  "What was the name of your first school?",
  "What is your favourite food?",
  "What was the name of your first pet?",
  "In which city were you born?",
];

const TABS = [
  ["dashboard", "Dashboard"],
  ["trainer", "Trainers"],
  ["dietitian", "Dietitians"],
  ["member", "Members"],
  ["attendance", "Attendance"],
  ["progression", "Progression"],
  ["change_requests", "Change Requests"],
  ["reassignments", "Pending Reassignments"],
  ["plans", "Workout & Diet Plans"],
  ["handovers", "Handovers"],
  ["time_slots", "Time Slots"],
  ["payments", "Payments"],
];

const DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

// Standardized Domain-Specific Catalogs (§5.3) to eliminate manual typing
const TRAINER_SPECIALIZATIONS = [
  "Strength & Conditioning",
  "Bodybuilding & Hypertrophy",
  "CrossFit & Functional Training",
  "Weight Loss & HIIT",
  "Calisthenics & Bodyweight",
  "Injury Rehab & Posture",
  "Senior & Youth Fitness",
  "Yoga & Mobility",
];

const DIETITIAN_SPECIALIZATIONS = [
  "Weight Management & Fat Loss",
  "Sports & Athletic Nutrition",
  "Muscle Gain & Hypertrophy Diets",
  "Clinical & Metabolic Nutrition",
  "PCOS / PCOD & Hormonal Balance",
  "Keto & Low-Carb Nutrition",
  "Vegan & Plant-Based Diets",
  "Gut Health & Digestive Wellness",
];

const QUALIFICATIONS_CATALOG = [
  "ACE Certified Personal Trainer (CPT)",
  "NASM Certified Personal Trainer",
  "ISSA Certified Fitness Trainer",
  "CrossFit Level 1 / Level 2 Coach",
  "CSCS (Certified Strength & Conditioning Specialist)",
  "M.Sc. Clinical Nutrition & Dietetics",
  "B.Sc. Food Science & Nutrition",
  "Registered Dietitian (RD)",
  "Diploma in Sports Nutrition",
];

const fullName = (u) => (u ? `${u.name || ""} ${u.surname || ""}`.trim() : "-");

const emptyForm = {
  name: "",
  surname: "",
  gender: "",
  email: "",
  mobile: "",
  securityQuestion: QUESTIONS[0],
  securityAnswer: "",
  specialization: "",
  experience: "",
  qualification: "",
  shift: "morning",
  availability: "",
};

export default function OwnerDashboard({ user, onLogout }) {
  const [tab, setTab] = useState("dashboard");
  const [counts, setCounts] = useState(null);
  const [users, setUsers] = useState([]);
  const [staff, setStaff] = useState({ trainers: [], dietitians: [] });
  const [form, setForm] = useState(null); // null = hidden
  const [assign, setAssign] = useState(null);
  const [creds, setCreds] = useState(null);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  // Modals & detail views
  const [activeModal, setActiveModal] = useState(null); // { type: 'staff_docs' | 'member_health' | 'member_history' | 'plan_view' | 'approve_cr', data: ... }
  const [docsList, setDocsList] = useState([]);
  const [docsLoading, setDocsLoading] = useState(false);
  const [memberHistory, setMemberHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  // Change requests state
  const [changeRequests, setChangeRequests] = useState([]);
  const [crFilter, setCrFilter] = useState("all");
  const [crAction, setCrAction] = useState({ id: null, type: "", newAssigneeId: "", note: "" });

  // Reassignments state
  const [pendingReassigns, setPendingReassigns] = useState([]);
  const [reassignForm, setReassignForm] = useState({
    memberId: "",
    newAssigneeId: "",
    role: "trainer",
    timeSlotId: "",
    availableSlots: [],
  });

  // Plans state
  const [planType, setPlanType] = useState("workout");
  const [workoutPlans, setWorkoutPlans] = useState([]);
  const [dietPlans, setDietPlans] = useState([]);
  const [supplementPlans, setSupplementPlans] = useState([]);
  const [handovers, setHandovers] = useState([]);

  // Time Slots state
  const [timeSlots, setTimeSlots] = useState([]);
  const [slotForm, setSlotForm] = useState({
    trainerId: "",
    day: "Monday",
    startTime: "07:00",
    endTime: "08:00",
    shift: "morning",
  });

  const isStaff = tab === "trainer" || tab === "dietitian";

  const load = useCallback(async () => {
    setError("");
    try {
      if (tab === "dashboard") {
        const [dashCounts, crData, hrData, reassignData] = await Promise.all([
          api("/owner/dashboard"),
          api("/assignments/change-requests?status=pending").catch(() => ({ count: 0 })),
          api("/owner/health-requests?status=pending").catch(() => ({ count: 0 })),
          api("/owner/pending-reassignments").catch(() => ({ count: 0 })),
        ]);
        const pendingIds = new Set();
        for (const r of [...(crData.requests || []), ...(hrData.requests || [])]) {
          if (r?._id) pendingIds.add(String(r._id));
        }
        setCounts({
          ...dashCounts,
          pendingChangeRequests: pendingIds.size,
          pendingReassignments: reassignData.count || 0,
        });
      } else if (tab === "trainer" || tab === "dietitian" || tab === "member") {
        const d = await api(`/owner/users?role=${tab}`);
        setUsers(d.users || []);
        if (tab === "member") {
          const [t, dStaff] = await Promise.all([
            api("/owner/users?role=trainer"),
            api("/owner/users?role=dietitian"),
          ]);
          setStaff({ trainers: t.users || [], dietitians: dStaff.users || [] });
        }
      } else if (tab === "change_requests") {
        const [crRes, hrRes, tRes, dRes] = await Promise.all([
          api(`/assignments/change-requests${crFilter !== "all" ? `?status=${crFilter}` : ""}`).catch(() => ({ requests: [] })),
          api(`/owner/health-requests${crFilter !== "all" ? `?status=${crFilter}` : ""}`).catch(() => ({ requests: [] })),
          api("/owner/users?role=trainer"),
          api("/owner/users?role=dietitian"),
        ]);
        // Deduplicate by _id so health requests returned by both endpoints appear exactly ONCE
        const byId = new Map();
        for (const r of [...(crRes.requests || []), ...(hrRes.requests || []).map((x) => ({ ...x, type: "health" }))]) {
          if (r?._id) byId.set(String(r._id), r);
        }
        const combined = Array.from(byId.values()).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        setChangeRequests(combined);
        setStaff({ trainers: tRes.users || [], dietitians: dRes.users || [] });
      } else if (tab === "reassignments") {
        const [reRes, tRes, dRes] = await Promise.all([
          api("/owner/pending-reassignments"),
          api("/owner/users?role=trainer"),
          api("/owner/users?role=dietitian"),
        ]);
        setPendingReassigns(reRes.members || []);
        setStaff({ trainers: tRes.users || [], dietitians: dRes.users || [] });
      } else if (tab === "plans") {
        const [wRes, dRes, sRes] = await Promise.all([
          api("/workout-plans"),
          api("/diet-plans"),
          api("/diet-plans/supplements/all"),
        ]);
        setWorkoutPlans(wRes.plans || []);
        setDietPlans(dRes.plans || []);
        setSupplementPlans(sRes.supplements || []);
      } else if (tab === "handovers") {
        const hRes = await api("/handovers");
        setHandovers(hRes.handovers || []);
      } else if (tab === "time_slots") {
        const [slotsRes, tRes] = await Promise.all([
          api("/owner/time-slots"),
          api("/owner/users?role=trainer"),
        ]);
        setTimeSlots(slotsRes.slots || []);
        setStaff((prev) => ({ ...prev, trainers: tRes.users || [] }));
        if (tRes.users?.length && !slotForm.trainerId) {
          setSlotForm((f) => ({ ...f, trainerId: tRes.users[0]._id }));
        }
      }
    } catch (e) {
      setError(e.message);
    }
  }, [tab, crFilter, slotForm.trainerId]);

  useEffect(() => {
    load();
  }, [load]);

  const switchTab = (t) => {
    setTab(t);
    setForm(null);
    setAssign(null);
    setCreds(null);
    setActiveModal(null);
    setMsg("");
    setError("");
  };

  const setFormField = (k, v) => setForm((prev) => ({ ...prev, [k]: v }));

  const run = async (fn, okMsg) => {
    setError("");
    setMsg("");
    try {
      await fn();
      if (okMsg) setMsg(okMsg);
      await load();
    } catch (e) {
      setError(e.message);
    }
  };

  // ── User Management ───────────────────────────────────────────────────────────
  const saveUser = (e) => {
    e.preventDefault();
    const body = {
      name: form.name,
      surname: form.surname,
      gender: form.gender,
      email: form.email,
      mobile: form.mobile,
      specialization: form.specialization,
      experience: form.experience ? Number(form.experience) : undefined,
      qualification: form.qualification,
      shift: form.shift,
      availability: form.availability,
    };
    if (isStaff && form.securityAnswer) {
      body.securityQuestion = form.securityQuestion;
      body.securityAnswer = form.securityAnswer;
    }
    Object.keys(body).forEach((k) => {
      if (body[k] === "" || body[k] === undefined) delete body[k];
    });

    if (form._id) {
      return run(async () => {
        await api(`/owner/users/${form._id}`, "PUT", body);
        setForm(null);
      }, "User updated successfully");
    }
    return run(async () => {
      const d = await api("/owner/users", "POST", { ...body, role: tab });
      setCreds({
        name: fullName(d.user),
        loginId: d.user.userId,
        password: d.password,
      });
      setForm(null);
    }, "Account created successfully");
  };

  const editUser = (u) =>
    setForm({
      _id: u._id,
      name: u.name || "",
      surname: u.surname || "",
      gender: u.gender || "",
      email: u.email || "",
      mobile: u.mobile || "",
      specialization: u.specialization || "",
      experience: u.experience || "",
      qualification: u.qualification || "",
      shift: u.shift || "morning",
      availability: u.availability || "",
      securityQuestion: u.securityQuestion || QUESTIONS[0],
      securityAnswer: "",
    });

  const resetPassword = (u) => {
    if (!window.confirm(`Generate a new password for ${fullName(u)}?`)) return;
    run(async () => {
      const d = await api(`/owner/users/${u._id}/password`, "PUT");
      setCreds({ name: fullName(u), loginId: u.userId, password: d.password });
    }, "New password generated");
  };

  const removeUser = (u) => {
    if (window.confirm(`Delete ${fullName(u)} (${u.userId})? Note: User will be deactivated and historical records preserved.`))
      run(() => api(`/owner/users/${u._id}`, "DELETE"), "Account marked inactive (history preserved)");
  };

  const toggleUserStatus = (u) =>
    run(
      () =>
        api(`/owner/users/${u._id}`, "PUT", {
          status: u.status === "active" ? "inactive" : "active",
        }),
      "User status updated",
    );

  const toggleProfileLock = (u) => {
    const willLock = !u.profileLocked;
    const action = willLock ? "lock" : "unlock";
    if (!window.confirm(`Are you sure you want to ${action} profile editing for ${fullName(u)}?`)) return;
    run(
      () =>
        api(`/owner/users/${u._id}`, "PUT", {
          profileLocked: willLock,
        }),
      `Profile editing ${willLock ? "locked" : "unlocked"} for ${fullName(u)}`,
    );
  };

  const saveAssign = () =>
    run(async () => {
      await api(`/owner/members/${assign._id}/assign`, "PUT", {
        trainer: assign.trainer || null,
        dietitian: assign.dietitian || null,
      });
      setAssign(null);
    }, "Assignment updated successfully");

  // ── Document and Details Viewer ──────────────────────────────────────────────
  const viewStaffDocs = async (staffMember) => {
    setActiveModal({ type: "staff_docs", data: staffMember });
    setDocsLoading(true);
    try {
      const d = await api(`/documents?userId=${staffMember._id}`);
      setDocsList(d.documents || []);
    } catch (e) {
      setError(e.message);
      setDocsList([]);
    } finally {
      setDocsLoading(false);
    }
  };

  const viewMemberHealth = async (member) => {
    setActiveModal({ type: "member_health", data: member, loading: true });
    try {
      const res = await api(`/owner/members/${member._id}/health`);
      setActiveModal({
        type: "member_health",
        data: member,
        currentRecord: res.current,
        history: res.history || [],
        loading: false,
      });
    } catch (e) {
      setActiveModal({ type: "member_health", data: member, error: e.message, loading: false });
    }
  };

  const submitDirectHealthRecord = (memberId, payload) => {
    run(async () => {
      await api(`/owner/members/${memberId}/health`, "POST", payload);
      const res = await api(`/owner/members/${memberId}/health`);
      setActiveModal({
        type: "member_health",
        data: activeModal.data,
        currentRecord: res.current,
        history: res.history || [],
        loading: false,
      });
    }, "New Health Record version created successfully!");
  };

  const viewMemberHistory = async (member) => {
    setActiveModal({ type: "member_history", data: member });
    setHistoryLoading(true);
    try {
      const [hRes, dRes] = await Promise.all([
        api(`/assignments/history/${member._id}`),
        api(`/owner/members/${member._id}/detail`).catch(() => ({})),
      ]);
      setMemberHistory(hRes.history || []);
      setActiveModal({
        type: "member_history",
        data: member,
        details: dRes,
      });
    } catch (e) {
      setError(e.message);
      setMemberHistory([]);
    } finally {
      setHistoryLoading(false);
    }
  };

  // ── Change Requests Workflow ─────────────────────────────────────────────────
  const approveChangeRequest = async (cr) => {
    if (cr.type === "health") {
      setActiveModal({
        type: "approve_health_cr",
        data: cr,
        editedValues: { ...(cr.proposedValues || {}) },
        decisionNote: "",
      });
      return;
    }
    if (cr.type === "personal") {
      try {
        await api(`/assignments/change-requests/${cr._id}/approve`, "PUT", {
          decisionNote: "Approved by owner.",
        });
        setMsg("Personal information edit request approved (unlocked for 7 days).");
        await load();
      } catch (e) {
        setError(e.message);
      }
      return;
    }
    const list = cr.type === "trainer" ? staff.trainers : staff.dietitians;
    const defaultReplacement = list.find((s) => s.status === "active" && s._id !== cr.oldAssignee?._id);
    setCrAction({
      id: cr._id,
      type: cr.type,
      newAssigneeId: defaultReplacement?._id || "",
      note: "",
    });
    setActiveModal({ type: "approve_cr", data: cr });
  };

  const submitApproveHealthCR = (crId, decisionNote) => {
    run(async () => {
      await api(`/owner/health-requests/${crId}`, "PUT", {
        status: "approved",
        decisionNote: decisionNote || "Approved by owner",
      });
      setActiveModal(null);
    }, "Health request approved and new Health Record version created!");
  };

  const submitRejectHealthCR = (crId, decisionNote) => {
    if (!decisionNote || !decisionNote.trim()) {
      alert("A rejection reason is required when rejecting a health request.");
      return;
    }
    run(async () => {
      await api(`/owner/health-requests/${crId}`, "PUT", {
        status: "rejected",
        decisionNote: decisionNote.trim(),
      });
      setActiveModal(null);
    }, "Health request rejected.");
  };

  const submitApproveCR = () => {
    if (!crAction.newAssigneeId) {
      alert("Please select a replacement " + crAction.type);
      return;
    }
    run(async () => {
      await api(`/assignments/change-requests/${crAction.id}/approve`, "PUT", {
        newAssigneeId: crAction.newAssigneeId,
      });
      setActiveModal(null);
    }, "Change request approved successfully");
  };

  const rejectChangeRequest = (cr) => {
    const note = prompt("Enter rejection reason / note for member:", "Current request cannot be accommodated.");
    if (note === null) return;
    run(async () => {
      if (cr.type === "health") {
        await api(`/owner/health-requests/${cr._id}`, "PUT", {
          action: "reject",
          decisionNote: note,
        });
      } else {
        await api(`/assignments/change-requests/${cr._id}/reject`, "PUT", {
          ownerNote: note,
        });
      }
    }, "Change request rejected");
  };

  // ── Reassignment Workflow ───────────────────────────────────────────────────
  const startReassignment = async (member) => {
    const role = !member.assignedTrainer ? "trainer" : "dietitian";
    const availableStaff = role === "trainer" ? staff.trainers : staff.dietitians;
    const activeStaff = availableStaff.filter((s) => s.status === "active");

    let defaultSlots = [];
    if (role === "trainer" && activeStaff.length > 0) {
      try {
        const slotsRes = await api(`/owner/time-slots?trainerId=${activeStaff[0]._id}`);
        defaultSlots = (slotsRes.slots || []).filter((s) => !s.isBooked);
      } catch (_) { }
    }

    setReassignForm({
      memberId: member._id,
      memberName: fullName(member),
      role,
      newAssigneeId: activeStaff[0]?._id || "",
      timeSlotId: defaultSlots[0]?._id || "",
      availableSlots: defaultSlots,
    });
    setActiveModal({ type: "confirm_reassignment", data: member });
  };

  const handleReassignTrainerChange = async (trainerId) => {
    setReassignForm((prev) => ({ ...prev, newAssigneeId: trainerId, timeSlotId: "" }));
    try {
      const slotsRes = await api(`/owner/time-slots?trainerId=${trainerId}`);
      const freeSlots = (slotsRes.slots || []).filter((s) => !s.isBooked);
      setReassignForm((prev) => ({
        ...prev,
        availableSlots: freeSlots,
        timeSlotId: freeSlots[0]?._id || "",
      }));
    } catch (_) { }
  };

  const confirmReassignment = () => {
    if (!reassignForm.newAssigneeId) {
      alert("Please select a replacement staff");
      return;
    }
    if (reassignForm.role === "trainer" && !reassignForm.timeSlotId) {
      alert("Please select an available time slot for the trainer");
      return;
    }
    run(async () => {
      await api("/assignments/confirm-reassignment", "POST", {
        memberId: reassignForm.memberId,
        newAssigneeId: reassignForm.newAssigneeId,
        role: reassignForm.role,
        timeSlotId: reassignForm.role === "trainer" ? reassignForm.timeSlotId : undefined,
      });
      setActiveModal(null);
    }, "Reassignment confirmed successfully");
  };

  // ── Plan Approvals ───────────────────────────────────────────────────────────
  const updatePlanStatus = (planId, type, status) => {
    const endpoint = type === "workout" ? `/workout-plans/${planId}` : `/diet-plans/${planId}`;
    run(async () => {
      await api(endpoint, "PUT", { status });
    }, `Plan status updated to ${status}`);
  };

  // ── Time Slots Management ───────────────────────────────────────────────────
  const saveTimeSlot = (e) => {
    e.preventDefault();
    if (!slotForm.trainerId) {
      alert("Select a trainer");
      return;
    }
    run(async () => {
      await api("/owner/time-slots", "POST", slotForm);
      setSlotForm((f) => ({ ...f, startTime: "07:00", endTime: "08:00" }));
    }, "Time slot created");
  };

  const deleteTimeSlot = (slotId) => {
    if (!window.confirm("Deactivate this time slot?")) return;
    run(async () => {
      await api(`/owner/time-slots/${slotId}`, "DELETE");
    }, "Time slot deactivated");
  };

  const label = TABS.find((t) => t[0] === tab)?.[1] || "Dashboard";

  return (
    <div className="sg-shell">
      <aside className="sg-sidebar">
        <div className="sg-sidebar-brand">
          <span className="sg-brand-badge sg-brand-badge--sm" aria-hidden="true">
            <Icon name="dumbbell" size={18} />
          </span>
          <div className="sg-sidebar-brand-text">
            <strong>Smart Gym</strong>
            <span>Owner Portal</span>
          </div>
        </div>

        <nav className="sg-sidebar-nav" aria-label="Owner Navigation">
          {TABS.map(([k, l]) => (
            <button
              key={k}
              className={`sg-nav-item${tab === k ? " active" : ""}`}
              onClick={() => switchTab(k)}
            >
              <Icon name={OWNER_TAB_ICONS[k] || "dashboard"} size={18} />
              <span className="sg-nav-label">{l}</span>
              {k === "change_requests" && counts?.pendingChangeRequests > 0 && (
                <span className="sg-nav-count">
                  {counts.pendingChangeRequests}
                </span>
              )}
              {k === "reassignments" && counts?.pendingReassignments > 0 && (
                <span className="sg-nav-count">
                  {counts.pendingReassignments}
                </span>
              )}
            </button>
          ))}
        </nav>

        <div className="sg-sidebar-footer">
          <div className="sg-sidebar-user">
            <strong>{user.name}</strong>
            <span>{user.role}</span>
          </div>
          <button className="sg-logout-btn" onClick={onLogout}>
            <Icon name="logOut" size={16} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      <div className="sg-main">
        <header className="sg-topbar">
          <h1 className="sg-topbar-title">{label}</h1>
          <div className="sg-topbar-meta">
            <span>{user.name}</span>
            <span className="badge active">{user.role}</span>
          </div>
        </header>

        <main className="sg-content">
          {error && <p className="error">{error}</p>}
          {msg && <p className="ok">{msg}</p>}

          {tab === "payments" && <PaymentsPanel />}
      {tab === "attendance" && <AttendancePanel role="owner" />}
      {tab === "progression" && <ProgressionPanel role="owner" />}

          {/* Generated credentials modal/card */}
          {creds && (
            <div className="card sg-alert-info">
              <b>New Credentials for {creds.name}</b>
              <p>Login ID (mobile): <b className="sg-mono">{creds.loginId}</b></p>
              <p>Auto-generated Password: <b className="sg-mono">{creds.password}</b></p>
              <p className="sg-small sg-muted">
                Note down this password now. It will not be shown again.
              </p>
              <button onClick={() => setCreds(null)}>Done / Dismiss</button>
            </div>
          )}

          {/* ── TAB 1: DASHBOARD OVERVIEW ── */}
          {tab === "dashboard" && counts && (
            <>
              <div className="stats">
                <div className="card sg-stat-card">
                  <div>
                    <div className="sg-stat-label">Trainers</div>
                    <div className="sg-stat-value">{counts.trainers}</div>
                  </div>
                  <span className="sg-stat-icon sg-stat-icon--accent" aria-hidden="true">
                    <Icon name="dumbbell" size={20} />
                  </span>
                </div>
                <div className="card sg-stat-card">
                  <div>
                    <div className="sg-stat-label">Dietitians</div>
                    <div className="sg-stat-value">{counts.dietitians}</div>
                  </div>
                  <span className="sg-stat-icon sg-stat-icon--accent" aria-hidden="true">
                    <Icon name="nutrition" size={20} />
                  </span>
                </div>
                <div className="card sg-stat-card">
                  <div>
                    <div className="sg-stat-label">Members</div>
                    <div className="sg-stat-value">{counts.members}</div>
                  </div>
                  <span className="sg-stat-icon" aria-hidden="true">
                    <Icon name="users" size={20} />
                  </span>
                </div>
                <div className="card sg-stat-card">
                  <div>
                    <div className="sg-stat-label">Inactive Accounts</div>
                    <div className="sg-stat-value">{counts.inactive}</div>
                  </div>
                  <span className="sg-stat-icon" aria-hidden="true">
                    <Icon name="lock" size={20} />
                  </span>
                </div>
                <div className="card sg-stat-card">
                  <div>
                    <div className="sg-stat-label">Pending Change Requests</div>
                    <div className="sg-stat-value">{counts.pendingChangeRequests || 0}</div>
                  </div>
                  <span className="sg-stat-icon sg-stat-icon--error" aria-hidden="true">
                    <Icon name="clipboardList" size={20} />
                  </span>
                </div>
                <div className="card sg-stat-card">
                  <div>
                    <div className="sg-stat-label">Pending Reassignments</div>
                    <div className="sg-stat-value">{counts.pendingReassignments || 0}</div>
                  </div>
                  <span className="sg-stat-icon sg-stat-icon--warn" aria-hidden="true">
                    <Icon name="repeat" size={20} />
                  </span>
                </div>
              </div>

              <div className="card">
                <h3>System Quick Actions</h3>
                <p className="sg-section-subtitle">
                  Review pending change requests from members, reassign inactive staff, inspect workout and diet plans, or manage time slots.
                </p>
                <div className="sg-quick-grid">
                  <button className="sg-quick-btn" onClick={() => switchTab("change_requests")}>
                    <span className="sg-quick-btn-left">
                      <Icon name="clipboardList" size={18} />
                      <span>Review Change Requests</span>
                    </span>
                    <Icon name="arrowRight" size={16} />
                  </button>
                  <button className="sg-quick-btn" onClick={() => switchTab("reassignments")}>
                    <span className="sg-quick-btn-left">
                      <Icon name="repeat" size={18} />
                      <span>Check Reassignments</span>
                    </span>
                    <Icon name="arrowRight" size={16} />
                  </button>
                  <button className="sg-quick-btn" onClick={() => switchTab("plans")}>
                    <span className="sg-quick-btn-left">
                      <Icon name="fileText" size={18} />
                      <span>Review Plans</span>
                    </span>
                    <Icon name="arrowRight" size={16} />
                  </button>
                  <button className="sg-quick-btn" onClick={() => switchTab("time_slots")}>
                    <span className="sg-quick-btn-left">
                      <Icon name="clock" size={18} />
                      <span>Manage Time Slots</span>
                    </span>
                    <Icon name="arrowRight" size={16} />
                  </button>
                </div>
              </div>
            </>
          )}

          {/* ── TABS 2-4: TRAINERS, DIETITIANS, MEMBERS ── */}
          {(tab === "trainer" || tab === "dietitian" || tab === "member") && (
            <>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <h3>
                  {label}{" "}
                  <button
                    onClick={() => {
                      setCreds(null);
                      setForm({ ...emptyForm, shift: tab === "dietitian" ? "morning" : undefined });
                    }}
                  >
                    + Add New {label.slice(0, -1)}
                  </button>
                </h3>
              </div>

              {form && (
                <form className="card grid" onSubmit={saveUser}>
                  <label>
                    Name *
                    <input
                      value={form.name}
                      onChange={(e) => setFormField("name", e.target.value)}
                      required
                    />
                  </label>
                  <label>
                    Surname *
                    <input
                      value={form.surname}
                      onChange={(e) => setFormField("surname", e.target.value)}
                      required
                    />
                  </label>
                  <label>
                    Gender
                    <select
                      value={form.gender}
                      onChange={(e) => setFormField("gender", e.target.value)}
                      required={isStaff}
                    >
                      <option value="">-</option>
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="other">Other</option>
                    </select>
                  </label>
                  <label>
                    Email
                    <input
                      type="email"
                      value={form.email}
                      onChange={(e) => setFormField("email", e.target.value)}
                      required={isStaff}
                    />
                  </label>
                  <label>
                    Mobile (Login ID) *
                    <input
                      value={form.mobile}
                      pattern="[0-9]{10}"
                      title="10-digit mobile number"
                      onChange={(e) => setFormField("mobile", e.target.value)}
                      required
                    />
                  </label>

                  {isStaff && (
                    <>
                      <label>
                        Specialization (Standardized Domain) *
                        <select
                          value={form.specialization || ""}
                          onChange={(e) => setFormField("specialization", e.target.value)}
                          required
                        >
                          <option value="">-- Select Specialization --</option>
                          {(tab === "trainer"
                            ? TRAINER_SPECIALIZATIONS
                            : DIETITIAN_SPECIALIZATIONS
                          ).map((spec) => (
                            <option key={spec} value={spec}>
                              {spec}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label>
                        Experience (Years) *
                        <input
                          type="number"
                          min="0"
                          value={form.experience}
                          onChange={(e) => setFormField("experience", e.target.value)}
                          required
                        />
                      </label>
                      <label>
                        Qualification (Accredited Certification) *
                        <select
                          value={form.qualification || ""}
                          onChange={(e) => setFormField("qualification", e.target.value)}
                          required
                        >
                          <option value="">-- Select Qualification --</option>
                          {QUALIFICATIONS_CATALOG.map((q) => (
                            <option key={q} value={q}>
                              {q}
                            </option>
                          ))}
                        </select>
                      </label>
                      {tab === "dietitian" && (
                        <label>
                          Working Shift *
                          <select
                            value={form.shift}
                            onChange={(e) => setFormField("shift", e.target.value)}
                            required
                          >
                            <option value="morning">Morning (6 AM - 2 PM)</option>
                            <option value="evening">Evening (2 PM - 10 PM)</option>
                            <option value="both">Both Shifts (Full Day)</option>
                          </select>
                        </label>
                      )}
                      {tab === "trainer" && (
                        <label>
                          Availability / Working Hours
                          <input
                            value={form.availability}
                            placeholder="e.g. 6:00 AM - 12:00 PM"
                            onChange={(e) => setFormField("availability", e.target.value)}
                          />
                        </label>
                      )}
                      <label>
                        Security Question *
                        <select
                          value={form.securityQuestion}
                          onChange={(e) => setFormField("securityQuestion", e.target.value)}
                        >
                          {QUESTIONS.map((q) => (
                            <option key={q} value={q}>
                              {q}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label>
                        {form._id
                          ? "New Security Answer (leave empty to retain)"
                          : "Security Answer *"}
                        <input
                          value={form.securityAnswer}
                          onChange={(e) => setFormField("securityAnswer", e.target.value)}
                          required={!form._id}
                        />
                      </label>
                    </>
                  )}

                  <div style={{ gridColumn: "1 / -1", marginTop: 10 }}>
                    <button type="submit">
                      {form._id ? "Save Changes" : "Create Account (Password Auto-Generated)"}
                    </button>{" "}
                    <button type="button" onClick={() => setForm(null)}>
                      Cancel
                    </button>
                  </div>
                </form>
              )}

              {/* Member Direct Assignment Dialog */}
              {assign && (
                <div className="card sg-alert-info">
                  <b>Assign Staff for {assign.name}</b>
                  <div style={{ display: "flex", gap: 12, marginTop: 10, alignItems: "center" }}>
                    <label>
                      Trainer
                      <select
                        value={assign.trainer}
                        onChange={(e) => setAssign({ ...assign, trainer: e.target.value })}
                      >
                        <option value="">None</option>
                        {staff.trainers.map((t) => (
                          <option key={t._id} value={t._id}>
                            {fullName(t)} ({t.userId}) - {t.status}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Dietitian
                      <select
                        value={assign.dietitian}
                        onChange={(e) => setAssign({ ...assign, dietitian: e.target.value })}
                      >
                        <option value="">None</option>
                        {staff.dietitians.map((d) => (
                          <option key={d._id} value={d._id}>
                            {fullName(d)} ({d.userId}) - {d.status} ({d.shift || "all"})
                          </option>
                        ))}
                      </select>
                    </label>
                    <div style={{ alignSelf: "flex-end", marginBottom: 2 }}>
                      <button onClick={saveAssign}>Save Assignment</button>{" "}
                      <button onClick={() => setAssign(null)}>Cancel</button>
                    </div>
                  </div>
                </div>
              )}

              <table>
                <thead>
                  <tr>
                    <th>Login ID</th>
                    <th>Name</th>
                    <th>Email</th>
                    {isStaff && (
                      <>
                        <th>Specialization / Shift</th>
                        <th>Profile Lock</th>
                      </>
                    )}
                    {tab === "member" && (
                      <>
                        <th>Trainer</th>
                        <th>Dietitian</th>
                        <th>Assignment Status</th>
                      </>
                    )}
                    <th>Account Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u._id}>
                      <td><b>{u.userId}</b></td>
                      <td>{fullName(u)}</td>
                      <td>{u.email || "-"}</td>
                      {isStaff && (
                        <>
                          <td>
                            {u.specialization || "-"}
                            {u.shift ? ` (${u.shift})` : ""}
                          </td>
                          <td>
                            <span className={`badge ${u.profileLocked ? "pending" : "active"}`}>
                              {u.profileLocked ? "Locked" : "Unlocked"}
                            </span>
                          </td>
                        </>
                      )}
                      {tab === "member" && (
                        <>
                          <td>{u.assignedTrainer ? fullName(u.assignedTrainer) : "-"}</td>
                          <td>{u.assignedDietitian ? fullName(u.assignedDietitian) : "-"}</td>
                          <td>
                            <span className={`badge ${u.assignmentStatus || "pending"}`}>
                              {u.assignmentStatus || "none"}
                            </span>
                          </td>
                        </>
                      )}
                      <td>
                        <span className={`badge ${u.status}`}>
                          {u.status}
                        </span>
                      </td>
                      <td className="actions">
                        <button onClick={() => editUser(u)}>Edit</button>

                        {isStaff && (
                          <>
                            <button onClick={() => viewStaffDocs(u)}>
                              Documents & Details
                            </button>
                            <button
                              onClick={() => toggleProfileLock(u)}
                              style={{
                                background: u.profileLocked ? "#2e7d32" : "#ed6c02",
                                color: "#fff",
                                fontWeight: 500,
                              }}
                            >
                              {u.profileLocked ? "Unlock Profile" : "Lock Profile"}
                            </button>
                          </>
                        )}

                        {tab === "member" && (
                          <>
                            <button onClick={() => viewMemberHealth(u)}>
                              Health & Profile
                            </button>
                            <button onClick={() => viewMemberHistory(u)}>
                              History
                            </button>
                            <button
                              onClick={() =>
                                setAssign({
                                  _id: u._id,
                                  name: fullName(u),
                                  trainer: u.assignedTrainer?._id || "",
                                  dietitian: u.assignedDietitian?._id || "",
                                })
                              }
                            >
                              Assign
                            </button>
                          </>
                        )}

                        <button onClick={() => toggleUserStatus(u)}>
                          {u.status === "active" ? "Deactivate" : "Activate"}
                        </button>
                        <button onClick={() => resetPassword(u)}>
                          Reset PW
                        </button>
                        <button onClick={() => removeUser(u)} style={{ color: "#c62828" }}>
                          Deactivate (Delete)
                        </button>
                      </td>
                    </tr>
                  ))}
                  {users.length === 0 && (
                    <tr>
                      <td colSpan="8" style={{ textAlign: "center", padding: 20 }}>
                        No records found
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </>
          )}

          {/* ── TAB 5: CHANGE REQUESTS ── */}
          {tab === "change_requests" && (
            <>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <h3>Member Change Requests</h3>
                <div className="subnav">
                  {["all", "pending", "approved", "rejected"].map((st) => (
                    <button
                      key={st}
                      className={crFilter === st ? "active" : ""}
                      onClick={() => setCrFilter(st)}
                    >
                      {st.charAt(0).toUpperCase() + st.slice(1)}
                    </button>
                  ))}
                </div>
              </div>

              <table>
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Member</th>
                    <th>Request Type</th>
                    <th>Reason</th>
                    <th>Details</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {changeRequests.map((cr) => {
                    const unlockStatus =
                      cr.type === "health" || cr.type === "personal"
                        ? cr.consumedAt
                          ? "Used"
                          : cr.editUnlocked
                            ? `Unlocked until ${cr.unlockExpiresAt ? new Date(cr.unlockExpiresAt).toLocaleDateString() : "-"}`
                            : cr.status?.toLowerCase() === "expired"
                              ? "Expired"
                              : "Waiting"
                        : null;
                    return (
                      <tr key={cr._id}>
                        <td>{cr.createdAt ? new Date(cr.createdAt).toLocaleDateString() : "-"}</td>
                        <td>{fullName(cr.member)} ({cr.member?.userId})</td>
                        <td><b>{cr.type?.toUpperCase()}</b></td>
                        <td>{cr.reason}</td>
                        <td>
                          {cr.type === "health" || cr.type === "personal" ? (
                            <div style={{ fontSize: 12 }}>
                              <div>{cr.type === "health" ? `Health Record v${cr.member?.healthRecordVersion || 1}` : "Personal info"}</div>
                              {cr.areas && <div>Areas: {Array.isArray(cr.areas) ? cr.areas.join(", ") : String(cr.areas)}</div>}
                              <div>Permission: {unlockStatus}</div>
                            </div>
                          ) : (
                            <div style={{ fontSize: 12 }}>
                              <div>Current: {fullName(cr.oldAssignee)}</div>
                              <div>New: {cr.newAssignee ? fullName(cr.newAssignee) : "-"}</div>
                            </div>
                          )}
                        </td>
                        <td>
                          <span className={`badge ${cr.status}`}>
                            {cr.status}
                          </span>
                          {(cr.ownerNote || cr.decisionNote) && (
                            <div style={{ fontSize: 11, color: "#666", marginTop: 2 }}>
                              Note: {cr.ownerNote || cr.decisionNote}
                            </div>
                          )}
                        </td>
                        <td className="actions">
                          {cr.status?.toLowerCase() === "pending" ? (
                            <>
                              <button
                                onClick={() => approveChangeRequest(cr)}
                                style={{ background: "#2e7d32", color: "#fff", borderColor: "#2e7d32" }}
                              >
                                Approve
                              </button>
                              <button
                                onClick={() => rejectChangeRequest(cr)}
                                style={{ background: "#c62828", color: "#fff", borderColor: "#c62828" }}
                              >
                                Reject
                              </button>
                            </>
                          ) : (
                            <span style={{ fontSize: 12, color: "#777" }}>Decided ({cr.status})</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                  {changeRequests.length === 0 && (
                    <tr>
                      <td colSpan="7" style={{ textAlign: "center", padding: 20 }}>
                        No change requests in this status
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </>
          )}

          {/* ── TAB 6: PENDING REASSIGNMENTS ── */}
          {tab === "reassignments" && (
            <>
              <h3>Members Requiring Reassignment</h3>
              <p style={{ fontSize: 13, color: "#555" }}>
                When a Trainer or Dietitian becomes inactive or leaves, their assigned members are marked for owner-confirmed reassignment to preserve continuity.
              </p>
              <table>
                <thead>
                  <tr>
                    <th>Member Name</th>
                    <th>Mobile</th>
                    <th>Current Status</th>
                    <th>Assigned Trainer</th>
                    <th>Assigned Dietitian</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {pendingReassigns.map((m) => (
                    <tr key={m._id}>
                      <td><b>{fullName(m)}</b></td>
                      <td>{m.userId}</td>
                      <td>
                        <span className="badge reassignment_pending">
                          {m.assignmentStatus}
                        </span>
                      </td>
                      <td>
                        {m.assignedTrainer ? (
                          <>
                            {fullName(m.assignedTrainer)}{" "}
                            {m.assignedTrainer.status === "inactive" && (
                              <span className="badge inactive">Inactive</span>
                            )}
                          </>
                        ) : (
                          <span style={{ color: "#c62828" }}>Unassigned</span>
                        )}
                      </td>
                      <td>
                        {m.assignedDietitian ? (
                          <>
                            {fullName(m.assignedDietitian)}{" "}
                            {m.assignedDietitian.status === "inactive" && (
                              <span className="badge inactive">Inactive</span>
                            )}
                          </>
                        ) : (
                          <span style={{ color: "#c62828" }}>Unassigned</span>
                        )}
                      </td>
                      <td className="actions">
                        <button
                          onClick={() => startReassignment(m)}
                          style={{ background: "#1976d2", color: "#fff" }}
                        >
                          Reassign Now
                        </button>
                      </td>
                    </tr>
                  ))}
                  {pendingReassigns.length === 0 && (
                    <tr>
                      <td colSpan="6" style={{ textAlign: "center", padding: 20 }}>
                        No members currently pending reassignment
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </>
          )}

          {/* ── TAB 7: WORKOUT & DIET PLANS (READ-ONLY) ── */}
          {tab === "plans" && (
            <>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div>
                  <h3>Workout & Diet Plans</h3>
                  <p style={{ fontSize: 13, color: "#555", margin: "2px 0 8px 0" }}>
                    Owner view is read-only. Plans are approved by the assigned trainer or dietitian.
                  </p>
                </div>
                <div className="subnav">
                  <button
                    className={planType === "workout" ? "active" : ""}
                    onClick={() => setPlanType("workout")}
                  >
                    Workout plans ({workoutPlans.length})
                  </button>
                  <button
                    className={planType === "diet" ? "active" : ""}
                    onClick={() => setPlanType("diet")}
                  >
                    Diet plans ({dietPlans.length})
                  </button>
                  <button
                    className={planType === "supplements" ? "active" : ""}
                    onClick={() => setPlanType("supplements")}
                  >
                    Supplement lists ({supplementPlans.length})
                  </button>
                </div>
              </div>

              <table>
                <thead>
                  <tr>
                    <th>Member</th>
                    <th>Staff</th>
                    <th>Version</th>
                    <th>Status</th>
                    <th>Approved On</th>
                    <th>Source</th>
                    <th>Health Record</th>
                    <th>View</th>
                  </tr>
                </thead>
                <tbody>
                  {(planType === "workout" ? workoutPlans : planType === "diet" ? dietPlans : supplementPlans).map((p) => {
                    const staffObj = planType === "workout" ? p.trainer : (planType === "diet" ? p.dietitian : p.dietitianId);
                    const approvedDate = p.approvedAt || p.finalizedAt || p.createdAt;
                    const isDraft = p.isDraftPlaceholder || p.status === "Draft in progress";
                    return (
                      <tr key={p._id}>
                        <td>{fullName(p.member)} ({p.member?.userId || "-"})</td>
                        <td>{isDraft ? `Draft in progress by ${fullName(staffObj)}` : fullName(staffObj)}</td>
                        <td>{p.version ? `v${p.version}` : "-"}</td>
                        <td><span className={`badge ${p.status}`}>{p.status}</span></td>
                        <td>{isDraft ? "-" : (approvedDate ? new Date(approvedDate).toLocaleDateString() : "-")}</td>
                        <td>{p.source || "-"}</td>
                        <td>v{p.healthRecordVersion || 1}</td>
                        <td>
                          {isDraft ? (
                            <span style={{ fontSize: 12, color: "#777" }}>Draft (hidden)</span>
                          ) : (
                            <button onClick={() => setActiveModal({ type: "plan_view", plan: p, planType })}>
                              View
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                  {(planType === "workout" ? workoutPlans : planType === "diet" ? dietPlans : supplementPlans).length === 0 && (
                    <tr>
                      <td colSpan="8" style={{ textAlign: "center", padding: 20 }}>
                        No records yet
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </>
          )}

          {/* ── HANDOVERS TAB (READ-ONLY) ── */}
          {tab === "handovers" && (
            <>
              <h3>Handovers (Read-Only Snapshots)</h3>
              <table>
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Member</th>
                    <th>Kind</th>
                    <th>From Staff</th>
                    <th>To Staff</th>
                    <th>Reason</th>
                    <th>View</th>
                  </tr>
                </thead>
                <tbody>
                  {handovers.map((h) => (
                    <tr key={h._id}>
                      <td>{h.asOfDate ? new Date(h.asOfDate).toLocaleDateString() : "-"}</td>
                      <td>{fullName(h.memberId)} ({h.memberId?.userId || "-"})</td>
                      <td>{String(h.kind || "").toUpperCase()}</td>
                      <td>{fullName(h.fromStaffId)}</td>
                      <td>{fullName(h.toStaffId)}</td>
                      <td>{h.reason || "-"}</td>
                      <td>
                        <button onClick={() => setActiveModal({ type: "plan_view", plan: { member: h.memberId, status: "Read-only snapshot", notes: h.reason, ...h.content }, planType: "handover" })}>
                          View
                        </button>
                      </td>
                    </tr>
                  ))}
                  {handovers.length === 0 && (
                    <tr>
                      <td colSpan="7" style={{ textAlign: "center", padding: 20 }}>
                        No handover records yet
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </>
          )}

          {/* ── TAB 8: TIME SLOTS MANAGEMENT ── */}
          {tab === "time_slots" && (
            <>
              <h3>Trainer Time Slot Schedules</h3>
              <form className="card grid" onSubmit={saveTimeSlot}>
                <label>
                  Trainer *
                  <select
                    value={slotForm.trainerId}
                    onChange={(e) => setSlotForm({ ...slotForm, trainerId: e.target.value })}
                    required
                  >
                    <option value="">Select Trainer</option>
                    {staff.trainers.map((t) => (
                      <option key={t._id} value={t._id}>
                        {fullName(t)} ({t.userId}) - {t.status}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Day of Week *
                  <select
                    value={slotForm.day}
                    onChange={(e) => setSlotForm({ ...slotForm, day: e.target.value })}
                  >
                    {DAYS.map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Start Time *
                  <input
                    type="time"
                    value={slotForm.startTime}
                    onChange={(e) => setSlotForm({ ...slotForm, startTime: e.target.value })}
                    required
                  />
                </label>
                <label>
                  End Time *
                  <input
                    type="time"
                    value={slotForm.endTime}
                    onChange={(e) => setSlotForm({ ...slotForm, endTime: e.target.value })}
                    required
                  />
                </label>
                <label>
                  Shift *
                  <select
                    value={slotForm.shift}
                    onChange={(e) => setSlotForm({ ...slotForm, shift: e.target.value })}
                  >
                    <option value="morning">Morning</option>
                    <option value="evening">Evening</option>
                  </select>
                </label>
                <div style={{ alignSelf: "flex-end", marginBottom: 2 }}>
                  <button type="submit">+ Create Slot</button>
                </div>
              </form>

              <table>
                <thead>
                  <tr>
                    <th>Trainer</th>
                    <th>Day</th>
                    <th>Time Window</th>
                    <th>Shift</th>
                    <th>Booked Status</th>
                    <th>Booked Member</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {timeSlots.map((s) => (
                    <tr key={s._id}>
                      <td>{fullName(s.trainer)}</td>
                      <td><b>{s.day}</b></td>
                      <td>{s.startTime} - {s.endTime}</td>
                      <td><span className="badge">{s.shift}</span></td>
                      <td>
                        <span className={`badge ${s.isBooked ? "inactive" : "active"}`}>
                          {s.isBooked ? "Booked" : "Available"}
                        </span>
                      </td>
                      <td>{s.bookedBy ? `${fullName(s.bookedBy)} (${s.bookedBy.userId})` : "-"}</td>
                      <td className="actions">
                        <button
                          onClick={() => deleteTimeSlot(s._id)}
                          style={{ color: "#c62828" }}
                        >
                          Deactivate
                        </button>
                      </td>
                    </tr>
                  ))}
                  {timeSlots.length === 0 && (
                    <tr>
                      <td colSpan="7" style={{ textAlign: "center", padding: 20 }}>
                        No time slots configured
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </>
          )}

          {/* ── MODALS ── */}

          {/* Staff Documents & Details Modal */}
          {activeModal?.type === "staff_docs" && (
            <div className="modal-overlay">
              <div className="modal">
                <div className="modal-header">
                  <h3>{fullName(activeModal.data)} — Professional Details & Documents</h3>
                  <button onClick={() => setActiveModal(null)}>Close</button>
                </div>

                <div className="details-grid">
                  <div className="detail-item">
                    <span>Role</span>
                    <strong>{activeModal.data.role?.toUpperCase()}</strong>
                  </div>
                  <div className="detail-item">
                    <span>Specialization</span>
                    <strong>{activeModal.data.specialization || "None specified"}</strong>
                  </div>
                  <div className="detail-item">
                    <span>Experience</span>
                    <strong>{activeModal.data.experience ? `${activeModal.data.experience} Years` : "Not provided"}</strong>
                  </div>
                  <div className="detail-item">
                    <span>Qualification</span>
                    <strong>{activeModal.data.qualification || "None"}</strong>
                  </div>
                  {activeModal.data.shift && (
                    <div className="detail-item">
                      <span>Assigned Shift</span>
                      <strong>{activeModal.data.shift}</strong>
                    </div>
                  )}
                  {activeModal.data.availability && (
                    <div className="detail-item">
                      <span>Availability</span>
                      <strong>{activeModal.data.availability}</strong>
                    </div>
                  )}
                </div>

                <h4 style={{ marginTop: 20, marginBottom: 10 }}>Uploaded Documents (GridFS)</h4>
                {docsLoading ? (
                  <p>Loading documents from GridFS...</p>
                ) : docsList.length === 0 ? (
                  <p style={{ color: "#777" }}>No documents uploaded by this staff member yet.</p>
                ) : (
                  <table>
                    <thead>
                      <tr>
                        <th>Type</th>
                        <th>Document Name</th>
                        <th>Issuing Org</th>
                        <th>Uploaded Date</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {docsList.map((doc) => (
                        <tr key={doc._id}>
                          <td><span className="badge">{doc.docType}</span></td>
                          <td>{doc.name || doc.originalName}</td>
                          <td>{doc.issuingOrg || "-"}</td>
                          <td>{doc.uploadedAt ? new Date(doc.uploadedAt).toLocaleDateString() : "-"}</td>
                          <td>
                            <button
                              onClick={() => viewFileBlob(doc.gridfsFileId)}
                              style={{ background: "#1976d2", color: "#fff" }}
                            >
                              View / Download
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}

          {/* Member Health & Profile Modal (B3 Versioned History & Direct Edit) */}
          {activeModal?.type === "member_health" && (
            <div className="modal-overlay">
              <div className="modal" style={{ maxWidth: 750, maxHeight: "90vh", overflowY: "auto" }}>
                <div className="modal-header">
                  <h3>{fullName(activeModal.data)} — Health & Medical History</h3>
                  <button onClick={() => setActiveModal(null)}>Close</button>
                </div>

                {activeModal.loading ? (
                  <p>Loading health records...</p>
                ) : (
                  <>
                    <div style={{ background: "#e8f5e9", border: "1px solid #c8e6c9", padding: 12, borderRadius: 6, marginBottom: 15 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <b style={{ color: "#2e7d32", fontSize: 15 }}>
                          Current Health Record: v{activeModal.currentRecord?.version || 1} (Active)
                        </b>
                        <span style={{ fontSize: 12, color: "#555" }}>
                          Updated: {activeModal.currentRecord?.createdAt ? new Date(activeModal.currentRecord.createdAt).toLocaleDateString() : "-"}
                        </span>
                      </div>
                      <p style={{ margin: "4px 0", fontSize: 12, color: "#333" }}>
                        <b>Reason:</b> {activeModal.currentRecord?.reason || "Initial record"} | <b>Changed By:</b> {activeModal.currentRecord?.changedBy?.toUpperCase() || "SYSTEM"}
                      </p>
                    </div>

                    <div className="details-grid">
                      <div className="detail-item">
                        <span>Height / Weight</span>
                        <strong>
                          {activeModal.currentRecord?.heightCm || activeModal.data.height || "-"} cm /{" "}
                          {activeModal.currentRecord?.weightKg || activeModal.data.weight || "-"} kg
                        </strong>
                      </div>
                      <div className="detail-item">
                        <span>Body Fat</span>
                        <strong>{activeModal.currentRecord?.bodyFatPct ?? activeModal.data.bodyFat ?? "-"}%</strong>
                      </div>
                      <div className="detail-item">
                        <span>Fitness Goal</span>
                        <strong>{activeModal.currentRecord?.goal || activeModal.data.fitnessGoal || "-"}</strong>
                      </div>
                      <div className="detail-item">
                        <span>Fitness Level</span>
                        <strong>{activeModal.currentRecord?.fitnessLevel || activeModal.data.fitnessLevel || "-"}</strong>
                      </div>
                      <div className="detail-item">
                        <span>Days Per Week</span>
                        <strong>{activeModal.currentRecord?.daysPerWeek || 4} days</strong>
                      </div>
                      <div className="detail-item">
                        <span>Workout Experience</span>
                        <strong>{activeModal.currentRecord?.experienceLevel || activeModal.data.workoutExperience || "-"}</strong>
                      </div>
                      <div className="detail-item" style={{ gridColumn: "1 / -1" }}>
                        <span>Injuries</span>
                        <strong style={{ color: "#c62828" }}>
                          {Array.isArray(activeModal.currentRecord?.injuries) && activeModal.currentRecord.injuries.length > 0
                            ? activeModal.currentRecord.injuries.join(", ")
                            : activeModal.data.injuries || "None reported"}
                        </strong>
                      </div>
                      <div className="detail-item" style={{ gridColumn: "1 / -1" }}>
                        <span>Medical Conditions</span>
                        <strong style={{ color: "#e65100" }}>
                          {Array.isArray(activeModal.currentRecord?.conditions) && activeModal.currentRecord.conditions.length > 0
                            ? activeModal.currentRecord.conditions.join(", ")
                            : activeModal.data.medicalConditions || "None reported"}
                        </strong>
                      </div>
                    </div>

                    <h4 style={{ marginTop: 20 }}>Health Record Version History (Immutable)</h4>
                    {activeModal.history?.length > 0 ? (
                      <table>
                        <thead>
                          <tr>
                            <th>Version</th>
                            <th>Date</th>
                            <th>Changed By</th>
                            <th>Reason for Change</th>
                            <th>Weight / Height</th>
                            <th>Goal</th>
                            <th>Injuries</th>
                          </tr>
                        </thead>
                        <tbody>
                          {activeModal.history.map((h) => (
                            <tr key={h._id}>
                              <td><b>v{h.version}</b> {h.isCurrent && <span className="badge active">Current</span>}</td>
                              <td>{new Date(h.createdAt).toLocaleDateString()}</td>
                              <td>{h.changedBy?.toUpperCase()}</td>
                              <td>{h.reason}</td>
                              <td>{h.weightKg} kg / {h.heightCm} cm</td>
                              <td>{h.goal}</td>
                              <td>{Array.isArray(h.injuries) ? h.injuries.join(", ") : "-"}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    ) : (
                      <p style={{ color: "#777" }}>No previous health versions recorded.</p>
                    )}

                    {/* Direct New Version Form */}
                    <div style={{ marginTop: 20, padding: 15, background: "#f5f5f5", borderRadius: 6, border: "1px solid #ddd" }}>
                      <h4>Add New Health Record Version (Owner Override)</h4>
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          const fd = new FormData(e.target);
                          const payload = {
                            heightCm: Number(fd.get("heightCm")),
                            weightKg: Number(fd.get("weightKg")),
                            bodyFatPct: fd.get("bodyFatPct") ? Number(fd.get("bodyFatPct")) : undefined,
                            goal: fd.get("goal"),
                            fitnessLevel: fd.get("fitnessLevel"),
                            experienceLevel: fd.get("experienceLevel"),
                            injuries: fd.get("injuries") ? fd.get("injuries").split(",").map((s) => s.trim()) : [],
                            conditions: fd.get("conditions") ? fd.get("conditions").split(",").map((s) => s.trim()) : [],
                            reason: fd.get("reason"),
                          };
                          if (!payload.reason || !payload.reason.trim()) {
                            alert("A mandatory reason is required to create a new health record version.");
                            return;
                          }
                          submitDirectHealthRecord(activeModal.data._id, payload);
                        }}
                      >
                        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 10 }}>
                          <label>
                            Weight (kg) *
                            <input
                              type="number"
                              name="weightKg"
                              step="0.1"
                              defaultValue={activeModal.currentRecord?.weightKg || activeModal.data.weight || 70}
                              required
                            />
                          </label>
                          <label>
                            Height (cm) *
                            <input
                              type="number"
                              name="heightCm"
                              defaultValue={activeModal.currentRecord?.heightCm || activeModal.data.height || 175}
                              required
                            />
                          </label>
                          <label>
                            Body Fat (%)
                            <input
                              type="number"
                              name="bodyFatPct"
                              step="0.1"
                              defaultValue={activeModal.currentRecord?.bodyFatPct ?? activeModal.data.bodyFat ?? ""}
                            />
                          </label>
                          <label>
                            Fitness Goal
                            <select name="goal" defaultValue={activeModal.currentRecord?.goal || activeModal.data.fitnessGoal || "general_fitness"}>
                              <option value="general_fitness">General Fitness</option>
                              <option value="weight_loss">Weight Loss</option>
                              <option value="muscle_gain">Muscle Gain</option>
                              <option value="strength">Strength</option>
                              <option value="endurance">Endurance</option>
                            </select>
                          </label>
                          <label>
                            Fitness Level
                            <select name="fitnessLevel" defaultValue={activeModal.currentRecord?.fitnessLevel || activeModal.data.fitnessLevel || "beginner"}>
                              <option value="beginner">Beginner</option>
                              <option value="intermediate">Intermediate</option>
                              <option value="advanced">Advanced</option>
                            </select>
                          </label>
                          <label>
                            Experience
                            <select name="experienceLevel" defaultValue={activeModal.currentRecord?.experienceLevel || activeModal.data.workoutExperience || "none"}>
                              <option value="none">None</option>
                              <option value="less_than_1_year">Less than 1 year</option>
                              <option value="1_to_3_years">1 to 3 years</option>
                              <option value="more_than_3_years">More than 3 years</option>
                            </select>
                          </label>
                          <label style={{ gridColumn: "1 / -1" }}>
                            Injuries (comma separated)
                            <input
                              name="injuries"
                              defaultValue={Array.isArray(activeModal.currentRecord?.injuries) ? activeModal.currentRecord.injuries.join(", ") : ""}
                              placeholder="e.g. lower back pain, knee meniscus strain"
                            />
                          </label>
                          <label style={{ gridColumn: "1 / -1" }}>
                            Medical Conditions (comma separated)
                            <input
                              name="conditions"
                              defaultValue={Array.isArray(activeModal.currentRecord?.conditions) ? activeModal.currentRecord.conditions.join(", ") : ""}
                              placeholder="e.g. hypertension, asthma"
                            />
                          </label>
                          <label style={{ gridColumn: "1 / -1" }}>
                            <b>Mandatory Reason for Health Update *</b>
                            <input
                              name="reason"
                              placeholder="e.g. Doctor recommendation post-rehab; updated body measurements"
                              required
                              style={{ borderColor: "#2e7d32", borderWidth: 2 }}
                            />
                          </label>
                        </div>
                        <div style={{ marginTop: 12 }}>
                          <button type="submit" style={{ background: "#2e7d32", color: "#fff", fontWeight: "bold" }}>
                            Save & Create Health Version
                          </button>
                        </div>
                      </form>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {/* Member History Modal */}
          {activeModal?.type === "member_history" && (
            <div className="modal-overlay">
              <div className="modal">
                <div className="modal-header">
                  <h3>{fullName(activeModal.data)} — Historical Records (Preserved)</h3>
                  <button onClick={() => setActiveModal(null)}>Close</button>
                </div>

                <h4>Assignment History</h4>
                {historyLoading ? (
                  <p>Loading historical records...</p>
                ) : memberHistory.length === 0 ? (
                  <p style={{ color: "#777" }}>No past assignments recorded yet.</p>
                ) : (
                  <table>
                    <thead>
                      <tr>
                        <th>Role</th>
                        <th>Assigned Person</th>
                        <th>From Date</th>
                        <th>To Date</th>
                        <th>Reason / Event</th>
                      </tr>
                    </thead>
                    <tbody>
                      {memberHistory.map((h) => (
                        <tr key={h._id}>
                          <td><span className="badge">{h.role}</span></td>
                          <td>{fullName(h.person)}</td>
                          <td>{h.fromDate ? new Date(h.fromDate).toLocaleDateString() : "-"}</td>
                          <td>{h.toDate ? new Date(h.toDate).toLocaleDateString() : "Active (Current)"}</td>
                          <td>{h.reason || "Initial assignment"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}

                {activeModal.details?.workoutPlan && (
                  <div style={{ marginTop: 20 }}>
                    <h4>Active Workout Plan</h4>
                    <p>Status: <span className={`badge ${activeModal.details.workoutPlan.status}`}>{activeModal.details.workoutPlan.status}</span></p>
                    <p>Trainer: {fullName(activeModal.details.workoutPlan.trainer)}</p>
                  </div>
                )}

                {activeModal.details?.dietPlan && (
                  <div style={{ marginTop: 20 }}>
                    <h4>Active Diet Plan</h4>
                    <p>Status: <span className={`badge ${activeModal.details.dietPlan.status}`}>{activeModal.details.dietPlan.status}</span></p>
                    <p>Dietitian: {fullName(activeModal.details.dietPlan.dietitian)}</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Approve Change Request Modal */}
          {activeModal?.type === "approve_cr" && (
            <div className="modal-overlay">
              <div className="modal" style={{ maxWidth: 500 }}>
                <div className="modal-header">
                  <h3>Approve {activeModal.data.type?.toUpperCase()} Change Request</h3>
                  <button onClick={() => setActiveModal(null)}>Close</button>
                </div>
                <p>
                  Member: <b>{fullName(activeModal.data.member)}</b>
                </p>
                <p>
                  Reason: <em>"{activeModal.data.reason}"</em>
                </p>
                <label style={{ margin: "16px 0" }}>
                  Choose Replacement {activeModal.data.type?.toUpperCase()} *
                  <select
                    value={crAction.newAssigneeId}
                    onChange={(e) => setCrAction({ ...crAction, newAssigneeId: e.target.value })}
                  >
                    <option value="">Select replacement</option>
                    {(crAction.type === "trainer" ? staff.trainers : staff.dietitians)
                      .filter((s) => s.status === "active" && s._id !== activeModal.data.oldAssignee?._id)
                      .map((s) => (
                        <option key={s._id} value={s._id}>
                          {fullName(s)} ({s.userId}) {s.specialization ? `- ${s.specialization}` : ""}
                        </option>
                      ))}
                  </select>
                </label>
                <div style={{ display: "flex", gap: 10 }}>
                  <button
                    onClick={submitApproveCR}
                    style={{ background: "#2e7d32", color: "#fff", borderColor: "#2e7d32" }}
                  >
                    Confirm Approval
                  </button>
                  <button onClick={() => setActiveModal(null)}>Cancel</button>
                </div>
              </div>
            </div>
          )}

          {/* Approve Health Change Request Modal (E2) */}
          {activeModal?.type === "approve_health_cr" && (
            <div className="modal-overlay">
              <div className="modal" style={{ maxWidth: 700, maxHeight: "90vh", overflowY: "auto" }}>
                <div className="modal-header">
                  <h3>Review Health Update Request</h3>
                  <button onClick={() => setActiveModal(null)}>Close</button>
                </div>
                <p>
                  Member: <b>{fullName(activeModal.data.member)}</b> ({activeModal.data.member?.userId})
                </p>
                <p className="sg-alert-warning">
                  <b>Member's Reason:</b> <em>"{activeModal.data.reason}"</em>
                </p>

                <h4 style={{ margin: "16px 0 8px 0" }}>Proposed Changes (Two-Column Comparison)</h4>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                  <thead>
                    <tr style={{ background: "#f0f4f8", textAlign: "left" }}>
                      <th style={{ padding: 8 }}>Field</th>
                      <th style={{ padding: 8 }}>Current Value</th>
                      <th style={{ padding: 8 }}>Proposed Value</th>
                      <th style={{ padding: 8 }}>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      {
                        label: "Weight",
                        cur: activeModal.data.member?.weight ? `${activeModal.data.member.weight} kg` : "-",
                        prop: activeModal.data.proposedValues?.weightKg ? `${activeModal.data.proposedValues.weightKg} kg` : (activeModal.data.proposedValues?.weight ? `${activeModal.data.proposedValues.weight} kg` : "-"),
                      },
                      {
                        label: "Height",
                        cur: activeModal.data.member?.height ? `${activeModal.data.member.height} cm` : "-",
                        prop: activeModal.data.proposedValues?.heightCm ? `${activeModal.data.proposedValues.heightCm} cm` : "-",
                      },
                      {
                        label: "Body Fat",
                        cur: activeModal.data.member?.bodyFat !== undefined ? `${activeModal.data.member.bodyFat}%` : "-",
                        prop: activeModal.data.proposedValues?.bodyFatPct !== undefined ? `${activeModal.data.proposedValues.bodyFatPct}%` : "-",
                      },
                      {
                        label: "Injuries",
                        cur: activeModal.data.member?.injuries || "None",
                        prop: activeModal.data.proposedValues?.injuries ? (Array.isArray(activeModal.data.proposedValues.injuries) ? activeModal.data.proposedValues.injuries.join(", ") : activeModal.data.proposedValues.injuries) : "-",
                      },
                      {
                        label: "Medical Conditions",
                        cur: activeModal.data.member?.medicalConditions || "None",
                        prop: activeModal.data.proposedValues?.medicalConditions || (activeModal.data.proposedValues?.conditions ? (Array.isArray(activeModal.data.proposedValues.conditions) ? activeModal.data.proposedValues.conditions.join(", ") : activeModal.data.proposedValues.conditions) : "-"),
                      },
                    ].map((row, idx) => {
                      const changed = row.prop !== "-" && row.prop !== row.cur;
                      return (
                        <tr key={idx} style={{ background: changed ? "#fff9c4" : idx % 2 === 0 ? "#fafafa" : "#fff", borderBottom: "1px solid #e0e0e0" }}>
                          <td style={{ padding: 8, fontWeight: "bold" }}>{row.label}</td>
                          <td style={{ padding: 8, color: "#555" }}>{row.cur}</td>
                          <td style={{ padding: 8, fontWeight: changed ? "bold" : "normal", color: changed ? "#b71c1c" : "#333" }}>{row.prop}</td>
                          <td style={{ padding: 8 }}>
                            {changed ? <span className="badge" style={{ background: "#ff9800", color: "#fff" }}>Changed</span> : <span style={{ color: "#999" }}>Unchanged</span>}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>

                <div style={{ marginTop: 16 }}>
                  <label style={{ display: "block", marginBottom: 6, fontWeight: "bold" }}>
                    Decision Note for Member (optional on Approve, required on Reject):
                  </label>
                  <input
                    id="healthDecisionNote"
                    style={{ width: "100%", padding: 8, boxSizing: "border-box", border: "1px solid #ccc", borderRadius: 4 }}
                    placeholder="e.g. Approved. Medical details reviewed. / Reason for rejection..."
                    defaultValue="Approved by owner."
                  />
                </div>

                <div style={{ display: "flex", gap: 10, marginTop: 16, justifyContent: "flex-end" }}>
                  <button
                    type="button"
                    onClick={() => {
                      const note = document.getElementById("healthDecisionNote")?.value;
                      submitApproveHealthCR(activeModal.data._id, note);
                    }}
                    style={{ background: "#2e7d32", color: "#fff", borderColor: "#2e7d32", fontWeight: "bold", padding: "8px 16px" }}
                  >
                    Approve Request
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const note = document.getElementById("healthDecisionNote")?.value;
                      submitRejectHealthCR(activeModal.data._id, note);
                    }}
                    style={{ background: "#c62828", color: "#fff", borderColor: "#c62828", fontWeight: "bold", padding: "8px 16px" }}
                  >
                    Reject Request
                  </button>
                  <button type="button" onClick={() => setActiveModal(null)} style={{ padding: "8px 16px" }}>
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Confirm Reassignment Modal */}
          {activeModal?.type === "confirm_reassignment" && (
            <div className="modal-overlay">
              <div className="modal" style={{ maxWidth: 550 }}>
                <div className="modal-header">
                  <h3>Confirm Reassignment for {reassignForm.memberName}</h3>
                  <button onClick={() => setActiveModal(null)}>Close</button>
                </div>

                <label style={{ margin: "10px 0" }}>
                  Reassignment Role
                  <select
                    value={reassignForm.role}
                    onChange={(e) => {
                      const role = e.target.value;
                      const available = role === "trainer" ? staff.trainers : staff.dietitians;
                      const first = available.find((s) => s.status === "active");
                      setReassignForm((f) => ({
                        ...f,
                        role,
                        newAssigneeId: first?._id || "",
                        timeSlotId: "",
                      }));
                    }}
                  >
                    <option value="trainer">Trainer</option>
                    <option value="dietitian">Dietitian</option>
                  </select>
                </label>

                <label style={{ margin: "10px 0" }}>
                  Replacement {reassignForm.role.toUpperCase()} *
                  <select
                    value={reassignForm.newAssigneeId}
                    onChange={(e) => {
                      if (reassignForm.role === "trainer") {
                        handleReassignTrainerChange(e.target.value);
                      } else {
                        setReassignForm({ ...reassignForm, newAssigneeId: e.target.value });
                      }
                    }}
                  >
                    <option value="">Select replacement</option>
                    {(reassignForm.role === "trainer" ? staff.trainers : staff.dietitians)
                      .filter((s) => s.status === "active")
                      .map((s) => (
                        <option key={s._id} value={s._id}>
                          {fullName(s)} ({s.userId}) {s.specialization ? `- ${s.specialization}` : ""}
                        </option>
                      ))}
                  </select>
                </label>

                {reassignForm.role === "trainer" && (
                  <label style={{ margin: "10px 0" }}>
                    Select Available Time Slot *
                    <select
                      value={reassignForm.timeSlotId}
                      onChange={(e) => setReassignForm({ ...reassignForm, timeSlotId: e.target.value })}
                    >
                      <option value="">Select slot</option>
                      {reassignForm.availableSlots.map((sl) => (
                        <option key={sl._id} value={sl._id}>
                          {sl.day}: {sl.startTime} - {sl.endTime} ({sl.shift})
                        </option>
                      ))}
                    </select>
                    {reassignForm.availableSlots.length === 0 && reassignForm.newAssigneeId && (
                      <span style={{ color: "#c62828", fontSize: 11 }}>
                        No unbooked slots available for this trainer. Please add slots first in Time Slots tab.
                      </span>
                    )}
                  </label>
                )}

                <div style={{ display: "flex", gap: 10, marginTop: 15 }}>
                  <button
                    onClick={confirmReassignment}
                    style={{ background: "#1976d2", color: "#fff" }}
                  >
                    Confirm Reassignment
                  </button>
                  <button onClick={() => setActiveModal(null)}>Cancel</button>
                </div>
              </div>
            </div>
          )}

          {/* Plan Details Modal */}
          {activeModal?.type === "plan_view" && (
            <div className="modal-overlay">
              <div className="modal">
                <div className="modal-header">
                  <h3>
                    {activeModal.planType === "workout" ? "Workout Plan" : "Diet Plan"} Details
                  </h3>
                  <button onClick={() => setActiveModal(null)}>Close</button>
                </div>

                <p>Member: <b>{fullName(activeModal.plan.member)}</b></p>
                <p>Status: <span className={`badge ${activeModal.plan.status}`}>{activeModal.plan.status}</span></p>
                {activeModal.plan.notes && (
                  <p>Notes: <em>{activeModal.plan.notes}</em></p>
                )}

                {activeModal.planType === "workout" && (
                  <div>
                    <h4>Weekly Schedule</h4>
                    {activeModal.plan.weeklyPlan?.map((w, idx) => (
                      <div key={idx} style={{ background: "#f8f9fa", padding: 10, borderRadius: 4, marginBottom: 8 }}>
                        <b>{w.day}: {w.focus || "General Fitness"}</b>
                        {w.exercises?.length > 0 ? (
                          w.exercises.map((ex, exIdx) => (
                            <div key={exIdx} style={{ fontSize: 13, marginLeft: 10 }}>
                              • {ex.name}: {ex.sets} sets × {ex.reps} reps {ex.restSeconds ? `(${ex.restSeconds}s rest)` : ""}
                            </div>
                          ))
                        ) : (
                          <div style={{ fontSize: 13, marginLeft: 10, fontStyle: "italic", color: "#666" }}>
                            Rest day (Rest and recovery)
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {activeModal.planType === "diet" && (
                  <div>
                    <h4>Weekly Diet Plan (Read-Only)</h4>
                    {activeModal.plan.targets && (
                      <p style={{ fontSize: 13 }}>
                        Target: {activeModal.plan.targets.dailyCalories} kcal | P {activeModal.plan.targets.dailyProteinG}g · C {activeModal.plan.targets.dailyCarbsG}g · F {activeModal.plan.targets.dailyFatG}g
                      </p>
                    )}
                    {(activeModal.plan.days || []).map((d, dIdx) => (
                      <div key={dIdx} style={{ background: "#f8f9fa", padding: 10, borderRadius: 4, marginBottom: 8 }}>
                        <b>{d.day} — {d.totalCalories} kcal (P {d.totalProteinG}g / C {d.totalCarbsG}g / F {d.totalFatG}g)</b>
                        {(d.meals || []).map((m, mIdx) => (
                          <div key={mIdx} style={{ fontSize: 13, marginLeft: 10, marginTop: 4 }}>
                            <b>{m.mealName} ({m.mealTime || "Scheduled"}) — {m.totalCalories} kcal</b>
                            {(m.items || []).map((it, itIdx) => (
                              <div key={itIdx} style={{ marginLeft: 10 }}>
                                • {it.food}: {it.quantityGrams || it.portion || "-"}g ({it.calories || 0} kcal, P {it.proteinG ?? it.protein ?? 0}g)
                              </div>
                            ))}
                          </div>
                        ))}
                      </div>
                    ))}
                    {(!activeModal.plan.days || activeModal.plan.days.length === 0) &&
                      (activeModal.plan.meals || []).map((m, idx) => (
                        <div key={idx} style={{ background: "#f8f9fa", padding: 10, borderRadius: 4, marginBottom: 8 }}>
                          <b>{m.mealName || m.mealType} ({m.mealTime || m.time || "Scheduled"})</b>
                          {(m.items || []).map((it, itIdx) => (
                            <div key={itIdx} style={{ fontSize: 13, marginLeft: 10 }}>
                              • {it.food}: {it.quantityGrams || it.portion} ({it.calories || 0} kcal, {it.proteinG ?? it.protein ?? 0}g protein)
                            </div>
                          ))}
                        </div>
                      ))}
                  </div>
                )}

                {activeModal.planType === "supplements" && (
                  <div>
                    <h4>Supplement Suggestions (Read-Only)</h4>
                    {activeModal.plan.consultDoctor && (
                      <p style={{ color: "#c62828", fontWeight: "bold" }}>
                        {activeModal.plan.doctorMessage || "Please consult your doctor or dietitian before taking supplements."}
                      </p>
                    )}
                    {(activeModal.plan.items || []).map((it, idx) => (
                      <div key={idx} style={{ background: "#f8f9fa", padding: 8, borderRadius: 4, marginBottom: 6 }}>
                        <b>{it.name}</b> — {it.reason}
                        <div style={{ fontSize: 12, color: "#555" }}>Dose: {it.doseRange} | When: {it.whenToTake}</div>
                      </div>
                    ))}
                  </div>
                )}

                {activeModal.planType === "handover" && (
                  <div style={{ fontSize: 13 }}>
                    <h4>Handover Snapshot (Read-Only)</h4>
                    <pre style={{ maxHeight: 350, overflow: "auto", background: "#f5f5f5", padding: 10 }}>
                      {JSON.stringify(activeModal.plan, null, 2)}
                    </pre>
                  </div>
                )}
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
