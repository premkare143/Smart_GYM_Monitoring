import { useCallback, useEffect, useState } from "react";
import Icon from "../design/Icon";
import { api, uploadFile, viewFileBlob } from "../api";
import DietitianPanel from "../components/DietitianPanel";
import AttendancePanel from "../components/AttendancePanel";
import ProgressionPanel from "../components/ProgressionPanel";

const FIELDS = [
  ["name", "Name"],
  ["surname", "Surname"],
  ["email", "Email"],
  ["gender", "Gender"],
  ["dob", "Date of Birth"],
  ["address", "Address"],
  ["qualification", "Qualification"],
  ["specialization", "Specialization"],
  ["experience", "Experience (years)"],
  ["availability", "Availability / Working Hours"],
];

const dateValue = (v) => (v ? String(v).slice(0, 10) : "");
const fullName = (u) => (u ? `${u.name || ""} ${u.surname || ""}`.trim() : "-");

const TRAINER_SPECS = [
  "Strength & Conditioning",
  "Bodybuilding & Hypertrophy",
  "CrossFit & Functional Training",
  "Weight Loss & HIIT",
  "Calisthenics & Bodyweight",
  "Injury Rehab & Posture",
  "Senior & Youth Fitness",
  "Yoga & Mobility",
];

const DIETITIAN_SPECS = [
  "Weight Management & Fat Loss",
  "Sports & Athletic Nutrition",
  "Muscle Gain & Hypertrophy Diets",
  "Clinical & Metabolic Nutrition",
  "PCOS / PCOD & Hormonal Balance",
  "Keto & Low-Carb Nutrition",
  "Vegan & Plant-Based Diets",
  "Gut Health & Digestive Wellness",
];

const QUALIFICATIONS = [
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

const STANDARD_COACHING_CUES = [
  "Keep core braced and maintain neutral spine throughout.",
  "Control 3-second eccentric phase; explosive concentric drive.",
  "Full range of motion: squeeze hard at peak contraction.",
  "Lead movement with elbows; avoid using swinging momentum.",
  "Keep knees tracking over toes, drive through midfoot.",
  "Maintain soft joints; avoid locking out elbows or knees.",
  "Rhythmic breathing: exhale on exertion, inhale on lowering.",
];

const CONTROLLED_EQUIPMENT = [
  "Dumbbells",
  "Barbell",
  "EZ Bar",
  "Flat Bench",
  "Incline Bench",
  "Cable Machine",
  "Lat Pulldown Machine",
  "Leg Press Machine",
  "Smith Machine",
  "Kettlebell",
  "Resistance Band",
  "Pull-up Bar",
  "Dip Bars",
  "Treadmill",
  "Stationary Bike",
  "Medicine Ball",
  "Stability Ball",
  "Foam Roller",
  "Yoga Mat",
  "No equipment",
];

const DEFAULT_EXERCISES = [
  "Flat Dumbbell Bench Press",
  "Incline Dumbbell Press",
  "Cable Chest Fly",
  "Tricep Rope Pushdown",
  "Lat Pulldown",
  "Chest-Supported Dumbbell Row",
  "Seated Cable Row",
  "Dumbbell Bicep Curl",
  "Leg Press",
  "Lying Leg Curl",
  "Standing Calf Raise",
  "Plank Hold",
  "Dumbbell Lateral Raise",
  "Cable Face Pulls",
  "Neutral-Grip Dumbbell Press",
  "Goblet Squat",
  "Push Ups",
  "Zone 2 Low-Intensity Walk",
];

export default function StaffDashboard({ user, onUserChange, onLogout }) {
  const isTrainer = user.role === "trainer";
  const sectionName = isTrainer ? "Workout Plans" : "Diet Plans";
  const [tab, setTab] = useState("profile");
  const [form, setForm] = useState({ ...user, dob: dateValue(user.dob) });
  const [members, setMembers] = useState([]);
  const [pw, setPw] = useState({ currentPassword: "", newPassword: "" });
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  // Documents state (Phase 7)
  const [documents, setDocuments] = useState([]);
  const [docLoading, setDocLoading] = useState(false);
  const [docForm, setDocForm] = useState({
    docType: "certificate",
    name: "",
    issuingOrg: "",
    certNumber: "",
    issueDate: "",
    expiryDate: "",
  });
  const [selectedFile, setSelectedFile] = useState(null);

  // Plans state (Phase 6 & 7)
  const [plans, setPlans] = useState([]);
  const [selectedMember, setSelectedMember] = useState("");
  const [newPlanText, setNewPlanText] = useState("");
  const [newPlanNotes, setNewPlanNotes] = useState("");
  const [openPlanRequest, setOpenPlanRequest] = useState(null);
  const [activePlan, setActivePlan] = useState(null);

  // Workout Plan Generation & Review State
  const [editingPlan, setEditingPlan] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [saveLoading, setSaveLoading] = useState(false);
  const [trainerNotesInput, setTrainerNotesInput] = useState("");
  const [viewingMember, setViewingMember] = useState(null);
  const availableExercises = DEFAULT_EXERCISES;
  const coachingCues = {};
  const exerciseVolumeMap = {};

  // Workout Plan Change Requests (from members)
  const [planChangeRequests, setPlanChangeRequests] = useState([]);
  // Q3: My Plans & Former Members (read-only)
  const [myPlans, setMyPlans] = useState([]);
  const [mySupplements, setMySupplements] = useState([]);
  const [formerMembers, setFormerMembers] = useState([]);
  const [myPlanSubTab, setMyPlanSubTab] = useState("plans");
  const [viewItem, setViewItem] = useState(null);

  const loadPlanChangeRequests = useCallback(async () => {
    if (!isTrainer) return;
    try {
      const res = await api("/recommendations/workout-change-requests/trainer");
      setPlanChangeRequests(res.requests || []);
    } catch (e) {
      // silent — trainer may have no requests
    }
  }, [isTrainer]);

  const loadDocuments = useCallback(async () => {
    setDocLoading(true);
    try {
      const d = await api("/documents");
      setDocuments(d.documents || []);
    } catch (e) {
      setError(e.message);
    } finally {
      setDocLoading(false);
    }
  }, []);

  const loadMembers = useCallback(async () => {
    try {
      const d = await api("/staff/members");
      setMembers(d.members || []);
      if (d.members?.length > 0 && !selectedMember) {
        setSelectedMember(d.members[0]._id);
      }
    } catch (e) {
      setError(e.message);
    }
  }, [selectedMember]);

  const loadPlans = useCallback(async (memberId) => {
    if (!memberId) return;
    try {
      const endpoint = isTrainer
        ? `/workout-plans/member/${memberId}`
        : `/diet-plans/member/${memberId}`;
      const d = await api(endpoint);
      setPlans(d.plans || []);
      if (isTrainer) {
        setOpenPlanRequest(d.openRequest || null);
        setActivePlan(d.activePlan || null);
        if (d.draft) {
          setEditingPlan(d.draft);
          setTrainerNotesInput(d.draft.notes || "");
        } else {
          setEditingPlan(null);
        }
      }
    } catch (e) {
      setError(e.message);
    }
  }, [isTrainer]);

  useEffect(() => {
    if (tab === "members" || tab === "section") {
      loadMembers();
    } else if (tab === "documents") {
      loadDocuments();
    }
    if (tab === "section" && isTrainer) {
      loadPlanChangeRequests();
    }
    if (tab === "my_plans") {
      if (isTrainer) {
        api("/workout-plans").then((r) => setMyPlans(r.plans || [])).catch((e) => setError(e.message));
      } else {
        Promise.all([api("/diet-plans"), api("/diet-plans/supplements/all")])
          .then(([dRes, sRes]) => {
            setMyPlans(dRes.plans || []);
            setMySupplements(sRes.supplements || []);
          })
          .catch((e) => setError(e.message));
      }
    } else if (tab === "former") {
      api("/handovers/former-members")
        .then((r) => setFormerMembers(r.formerMembers || []))
        .catch((e) => setError(e.message));
    }
  }, [tab, loadMembers, loadDocuments, loadPlanChangeRequests, isTrainer]);

  useEffect(() => {
    if (tab === "section" && selectedMember) {
      loadPlans(selectedMember);
    }
  }, [tab, selectedMember, loadPlans]);

  // Generate new ML workout plan draft (B2, B4, C4)
  const handleGeneratePlan = async (memberId) => {
    if (!memberId) {
      setError("Please select a member first.");
      return;
    }
    setAiLoading(true);
    setMsg("");
    setError("");
    try {
      const res = await api(`/workout-plans/generate/${memberId}`, "POST");
      setMsg(`New workout plan draft v${res.plan?.version} generated successfully!`);
      await loadPlans(memberId);
      setEditingPlan(res.plan);
      setTrainerNotesInput(res.plan?.notes || "");
    } catch (err) {
      setError(err.message || "Failed to generate workout plan. Ensure backend & ML services are running.");
    } finally {
      setAiLoading(false);
    }
  };

  const handleSaveDraft = async () => {
    if (!editingPlan) return;
    setSaveLoading(true);
    setMsg("");
    setError("");
    try {
      const res = await api(`/workout-plans/${editingPlan._id}`, "PUT", {
        weeklyPlan: editingPlan.weeklyPlan,
        notes: trainerNotesInput,
        splitType: editingPlan.splitType,
      });
      setEditingPlan(res.plan);
      setMsg(`Draft v${res.plan?.version} saved successfully.`);
      await loadPlans(selectedMember);
    } catch (err) {
      setError(err.message || "Failed to save draft changes.");
    } finally {
      setSaveLoading(false);
    }
  };

  const handleApprovePlan = async (planId) => {
    if (!planId) return;
    setAiLoading(true);
    setMsg("");
    setError("");
    try {
      const res = await api(`/workout-plans/${planId}/approve`, "POST", {
        trainerNotes: trainerNotesInput,
      });
      setMsg(res.message || "Workout plan approved and activated successfully!");
      setEditingPlan(null);
      await loadPlans(selectedMember);
      await loadPlanChangeRequests();
    } catch (err) {
      setError(err.message || "Failed to approve plan.");
    } finally {
      setAiLoading(false);
    }
  };

  const handleDismissChangeRequest = async (reqId) => {
    try {
      await api(`/recommendations/workout-change-requests/${reqId}/dismiss`, "PUT", {
        trainerNote: "Request reviewed — current plan is sufficient.",
      });
      setMsg("Change request dismissed.");
      await loadPlanChangeRequests();
    } catch (err) {
      setError(err.message);
    }
  };

  // Helper to edit exercise parameters in editingPlan
  const handleUpdateExercise = (dayIdx, exIdx, field, val) => {
    if (!editingPlan || !editingPlan.weeklyPlan) return;
    const updated = JSON.parse(JSON.stringify(editingPlan.weeklyPlan));

    if (field === "name") {
      updated[dayIdx].exercises[exIdx].name = val;
      const pred = exerciseVolumeMap?.[val];
      if (pred) {
        updated[dayIdx].exercises[exIdx].sets = pred.sets;
        updated[dayIdx].exercises[exIdx].reps = pred.reps;
        updated[dayIdx].exercises[exIdx].restSeconds = pred.restSeconds;
        updated[dayIdx].exercises[exIdx].notes = pred.notes || (coachingCues && coachingCues[val]) || "";
        updated[dayIdx].exercises[exIdx].equipment = pred.equipment || "No equipment";
      } else if (coachingCues && coachingCues[val]) {
        updated[dayIdx].exercises[exIdx].notes = coachingCues[val];
      }
    } else {
      updated[dayIdx].exercises[exIdx][field] = (field === "sets" || field === "reps" || field === "restSeconds") ? Number(val) : val;
    }

    setEditingPlan({ ...editingPlan, weeklyPlan: updated });
  };

  // Helper to remove an exercise from a day
  const handleRemoveExercise = (dayIdx, exIdx) => {
    if (!editingPlan || !editingPlan.weeklyPlan) return;
    const updated = JSON.parse(JSON.stringify(editingPlan.weeklyPlan));
    updated[dayIdx].exercises.splice(exIdx, 1);
    setEditingPlan({ ...editingPlan, weeklyPlan: updated });
  };

  // Helper to add an exercise to a day
  const handleAddExercise = (dayIdx) => {
    if (!editingPlan || !editingPlan.weeklyPlan) return;
    const defaultExName = (availableExercises && availableExercises.length > 0)
      ? availableExercises[0]
      : "Flat Dumbbell Bench Press";
    const pred = exerciseVolumeMap?.[defaultExName];
    const cue = pred?.notes || (coachingCues && coachingCues[defaultExName]) || STANDARD_COACHING_CUES[0];

    const updated = JSON.parse(JSON.stringify(editingPlan.weeklyPlan));
    updated[dayIdx].exercises = updated[dayIdx].exercises || [];
    updated[dayIdx].exercises.push({
      name: defaultExName,
      targetMuscle: "Strength & Conditioning",
      equipment: pred?.equipment || "Dumbbells",
      sets: pred?.sets || 3,
      reps: pred?.reps || 10,
      restSeconds: pred?.restSeconds || 60,
      notes: cue,
    });
    setEditingPlan({ ...editingPlan, weeklyPlan: updated });
  };

  const switchTab = (t) => {
    setTab(t);
    setMsg("");
    setError("");
  };

  const saveProfile = async (e) => {
    e.preventDefault();
    setMsg("");
    setError("");
    try {
      const payload = {};
      FIELDS.forEach(([k]) => {
        if (form[k] !== undefined && form[k] !== "")
          payload[k] = k === "experience" ? Number(form[k]) : form[k];
      });
      const d = await api("/staff/me", "PUT", payload);
      onUserChange(d.user);
      setMsg("Profile updated successfully");
    } catch (err) {
      setError(err.message);
    }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    setMsg("");
    setError("");
    try {
      await api("/staff/me/password", "PUT", pw);
      setPw({ currentPassword: "", newPassword: "" });
      setMsg("Password changed successfully");
    } catch (err) {
      setError(err.message);
    }
  };

  // ── Document Upload & Management (GridFS) ──────────────────────────────────
  const handleUploadDocument = async (e) => {
    e.preventDefault();
    if (!selectedFile) {
      setError("Please select a document file (.pdf, .jpg, .png)");
      return;
    }
    if (selectedFile.size > 5 * 1024 * 1024) {
      setError("File exceeds maximum allowed size of 5 MB");
      return;
    }

    setMsg("");
    setError("");
    const formData = new FormData();
    formData.append("file", selectedFile);
    formData.append("docType", docForm.docType);
    formData.append("name", docForm.name || selectedFile.name);
    if (docForm.issuingOrg) formData.append("issuingOrg", docForm.issuingOrg);
    if (docForm.certNumber) formData.append("certNumber", docForm.certNumber);
    if (docForm.issueDate) formData.append("issueDate", docForm.issueDate);
    if (docForm.expiryDate) formData.append("expiryDate", docForm.expiryDate);

    try {
      await uploadFile("/documents/upload", formData);
      setMsg("Document uploaded to GridFS successfully");
      setSelectedFile(null);
      setDocForm({
        docType: "certificate",
        name: "",
        issuingOrg: "",
        certNumber: "",
        issueDate: "",
        expiryDate: "",
      });
      loadDocuments();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteDocument = async (docId) => {
    if (!window.confirm("Delete this document?")) return;
    try {
      await api(`/documents/${docId}`, "DELETE");
      setMsg("Document deleted");
      loadDocuments();
    } catch (err) {
      setError(err.message);
    }
  };

  // ── Plan Creation & Finalization ───────────────────────────────────────────
  const handleCreatePlan = async (e) => {
    e.preventDefault();
    if (!selectedMember) {
      setError("Please select a member");
      return;
    }
    setMsg("");
    setError("");

    try {
      if (isTrainer) {
        // Simple 3-day sample workout structure from input
        const exercises = newPlanText.split("\n").filter((l) => l.trim()).map((l) => {
          const parts = l.split(",");
          return {
            name: parts[0]?.trim() || "Exercise",
            sets: Number(parts[1]?.trim()) || 3,
            reps: parts[2]?.trim() || "10",
            restSeconds: Number(parts[3]?.trim()) || 60,
          };
        });
        await api("/workout-plans", "POST", {
          memberId: selectedMember,
          weeklyPlan: [
            { day: 1, focus: "Strength & Conditioning", exercises: exercises.length ? exercises : [{ name: "Squats", sets: 3, reps: "10" }] },
          ],
          notes: newPlanNotes,
        });
      } else {
        // Meals structure
        const items = newPlanText.split("\n").filter((l) => l.trim()).map((l) => {
          const parts = l.split(",");
          return {
            food: parts[0]?.trim() || "Nutritious Food",
            portion: parts[1]?.trim() || "1 serving",
            calories: Number(parts[2]?.trim()) || 250,
            protein: Number(parts[3]?.trim()) || 20,
          };
        });
        await api("/diet-plans", "POST", {
          memberId: selectedMember,
          meals: [
            { mealType: "breakfast", time: "08:00 AM", items: items.length ? items : [{ food: "Oatmeal with Almonds", portion: "1 bowl", calories: 300, protein: 12 }] },
          ],
          notes: newPlanNotes,
        });
      }

      setMsg("Plan created with status: pending. Waiting for owner review.");
      setNewPlanText("");
      setNewPlanNotes("");
      loadPlans(selectedMember);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleFinalizePlan = async (planId) => {
    try {
      const endpoint = isTrainer
        ? `/workout-plans/${planId}/finalize`
        : `/diet-plans/${planId}/finalize`;
      await api(endpoint, "PUT");
      setMsg("Plan finalized and approved.");
      loadPlans(selectedMember);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="sg-shell">
      <aside className="sg-sidebar">
        <div className="sg-sidebar-brand">
          <span className="sg-brand-badge sg-brand-badge--sm" aria-hidden="true">
            <Icon name={isTrainer ? "dumbbell" : "nutrition"} size={18} />
          </span>
          <div className="sg-sidebar-brand-text">
            <strong>Smart Gym</strong>
            <span>{isTrainer ? "Trainer Portal" : "Dietitian Portal"}</span>
          </div>
        </div>

        <nav className="sg-sidebar-nav" aria-label="Staff Navigation">
          {[
            ["profile", "My Profile", "user"],
            ["documents", "My Documents (GridFS)", "folder"],
            ["members", "Assigned Members", "users"],
            ...(isTrainer ? [["attendance", "Attendance", "calendar"]] : []),
            ["section", sectionName, isTrainer ? "dumbbell" : "nutrition"],
            ["my_plans", "My plans", "fileText"],
            ["former", "Former members", "history"],
          ].map(([k, l, iconName]) => (
            <button
              key={k}
              className={`sg-nav-item${tab === k ? " active" : ""}`}
              onClick={() => switchTab(k)}
            >
              <Icon name={iconName} size={18} />
              <span className="sg-nav-label">{l}</span>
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
          <h1 className="sg-topbar-title">
            {{
              profile: "My Profile",
              documents: "My Documents",
              members: "Assigned Members",
              attendance: "Attendance",
              section: sectionName,
              my_plans: "My plans",
              former: "Former members",
            }[tab] || "Dashboard"}
          </h1>
          <div className="sg-topbar-meta">
            <span>{user.name}</span>
            <span className="badge active">{user.role}</span>
          </div>
        </header>

        <main className="sg-content">
          {error && <p className="error">{error}</p>}
          {msg && <p className="ok">{msg}</p>}

          {tab === "attendance" && isTrainer && <AttendancePanel role="trainer" />}
      {tab === "section" && isTrainer && selectedMember && (
        <ProgressionPanel role="trainer" memberId={selectedMember} />
      )}

          {/* ── PROFILE TAB ── */}
          {tab === "profile" && (
            <>
              <p>
                Login ID: <b>{user.userId}</b> | Shift / Hours:{" "}
                <b>{user.shift || user.availability || "Standard"}</b> | Status:{" "}
                <b>{user.status}</b>
              </p>

              {user.profileLocked ? (
                <div className="error sg-mb-3">
                  <b>Profile Finalized & Locked:</b> Your profile has been finalized. If you need to modify your qualifications, experience, or availability, contact the Gym Owner to unlock your profile.
                </div>
              ) : (
                <div className="ok sg-mb-3">
                  <b>Profile Open:</b> You can update your qualifications and availability once. After clicking Save, your profile locks automatically to preserve credentials.
                </div>
              )}

              <form className="card grid" onSubmit={saveProfile}>
                {FIELDS.map(([k, l]) => (
                  <label key={k}>
                    {l}
                    {k === "gender" ? (
                      <select
                        disabled={Boolean(user.profileLocked)}
                        value={form[k] || ""}
                        onChange={(e) => setForm({ ...form, [k]: e.target.value })}
                      >
                        <option value="">-</option>
                        <option value="male">Male</option>
                        <option value="female">Female</option>
                        <option value="other">Other</option>
                      </select>
                    ) : k === "specialization" ? (
                      <select
                        disabled={Boolean(user.profileLocked)}
                        value={form[k] || ""}
                        onChange={(e) => setForm({ ...form, [k]: e.target.value })}
                      >
                        <option value="">-- Select Specialization --</option>
                        {(isTrainer ? TRAINER_SPECS : DIETITIAN_SPECS).map((spec) => (
                          <option key={spec} value={spec}>
                            {spec}
                          </option>
                        ))}
                      </select>
                    ) : k === "qualification" ? (
                      <select
                        disabled={Boolean(user.profileLocked)}
                        value={form[k] || ""}
                        onChange={(e) => setForm({ ...form, [k]: e.target.value })}
                      >
                        <option value="">-- Select Qualification --</option>
                        {QUALIFICATIONS.map((q) => (
                          <option key={q} value={q}>
                            {q}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        disabled={Boolean(user.profileLocked)}
                        type={
                          k === "dob"
                            ? "date"
                            : k === "experience"
                              ? "number"
                              : "text"
                        }
                        value={form[k] ?? ""}
                        onChange={(e) => setForm({ ...form, [k]: e.target.value })}
                      />
                    )}
                  </label>
                ))}
                <div>
                  <button type="submit" disabled={Boolean(user.profileLocked)}>
                    {user.profileLocked ? "Profile Locked (Owner Unlock Required)" : "Save Profile & Lock"}
                  </button>
                </div>
              </form>

              <h3>Change Password</h3>
              <form className="card grid" onSubmit={changePassword}>
                <label>
                  Current Password
                  <input
                    type="password"
                    value={pw.currentPassword}
                    onChange={(e) =>
                      setPw({ ...pw, currentPassword: e.target.value })
                    }
                    required
                  />
                </label>
                <label>
                  New Password
                  <input
                    type="password"
                    minLength={6}
                    value={pw.newPassword}
                    onChange={(e) => setPw({ ...pw, newPassword: e.target.value })}
                    required
                  />
                </label>
                <div>
                  <button type="submit">Change Password</button>
                </div>
              </form>
            </>
          )}

          {/* ── DOCUMENTS TAB (Phase 7 GridFS) ── */}
          {tab === "documents" && (
            <>
              <h3>Upload Professional Documents & Certificates</h3>
              <p style={{ fontSize: 13, color: "#555" }}>
                Upload certification, qualification, or experience proofs. Files are stored securely in local MongoDB GridFS. Allowed formats: PDF, JPEG, PNG (max 5 MB).
              </p>

              <form className="card grid" onSubmit={handleUploadDocument}>
                <label>
                  Document Type *
                  <select
                    value={docForm.docType}
                    onChange={(e) => setDocForm({ ...docForm, docType: e.target.value })}
                  >
                    <option value="certificate">Professional Certificate</option>
                    <option value="experience">Experience Proof</option>
                    <option value="qualification">Educational Qualification</option>
                    <option value="other">Other</option>
                  </select>
                </label>
                <label>
                  Document Title *
                  <input
                    placeholder="e.g. ACE Certified Personal Trainer"
                    value={docForm.name}
                    onChange={(e) => setDocForm({ ...docForm, name: e.target.value })}
                    required
                  />
                </label>
                <label>
                  Issuing Organization
                  <input
                    placeholder="e.g. American Council on Exercise"
                    value={docForm.issuingOrg}
                    onChange={(e) => setDocForm({ ...docForm, issuingOrg: e.target.value })}
                  />
                </label>
                <label>
                  Certificate / Ref Number
                  <input
                    placeholder="e.g. CERT-2024-889"
                    value={docForm.certNumber}
                    onChange={(e) => setDocForm({ ...docForm, certNumber: e.target.value })}
                  />
                </label>
                <label>
                  Select File (.pdf, .jpg, .png max 5MB) *
                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    onChange={(e) => setSelectedFile(e.target.files[0] || null)}
                    required
                  />
                </label>
                <div style={{ alignSelf: "flex-end", marginBottom: 2 }}>
                  <button type="submit">Upload to GridFS</button>
                </div>
              </form>

              <h4>My Uploaded Documents</h4>
              {docLoading ? (
                <p>Loading files from GridFS...</p>
              ) : (
                <table>
                  <thead>
                    <tr>
                      <th>Type</th>
                      <th>Title</th>
                      <th>Issuing Org</th>
                      <th>File Name</th>
                      <th>Uploaded Date</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {documents.map((doc) => (
                      <tr key={doc._id}>
                        <td><span className="badge">{doc.docType}</span></td>
                        <td><b>{doc.name}</b></td>
                        <td>{doc.issuingOrg || "-"}</td>
                        <td>{doc.originalName}</td>
                        <td>{doc.uploadedAt ? new Date(doc.uploadedAt).toLocaleDateString() : "-"}</td>
                        <td className="actions">
                          <button
                            onClick={() => viewFileBlob(doc.gridfsFileId)}
                            style={{ background: "#1976d2", color: "#fff" }}
                          >
                            View / Download
                          </button>
                          <button
                            onClick={() => handleDeleteDocument(doc._id)}
                            style={{ color: "#c62828" }}
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                    {documents.length === 0 && (
                      <tr>
                        <td colSpan="6" style={{ textAlign: "center", padding: 20 }}>
                          No documents uploaded yet
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              )}
            </>
          )}

          {/* ── MEMBERS TAB ── */}
          {tab === "members" && (
            <>
              <h3>My Assigned Members ({members.length})</h3>

              {/* Member Details & Health Modal */}
              {viewingMember && (
                <div className="card">
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <h4 style={{ margin: 0, color: "#1976d2" }}>
                      Member Profile & Health: {fullName(viewingMember)} ({viewingMember.userId})
                    </h4>
                    <button type="button" onClick={() => setViewingMember(null)} style={{ fontSize: 12 }}>
                      Close Details
                    </button>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 12, marginTop: 12 }}>
                    <div><b>Mobile:</b> {viewingMember.mobile}</div>
                    <div><b>Gender:</b> {viewingMember.gender || "-"}</div>
                    <div><b>Height / Weight:</b> {viewingMember.height ? `${viewingMember.height} cm` : "-"} / {viewingMember.weight ? `${viewingMember.weight} kg` : "-"}</div>
                    <div><b>Fitness Level:</b> {viewingMember.fitnessLevel || "Beginner"}</div>
                    <div><b>Fitness Goal:</b> {viewingMember.fitnessGoal || "General Fitness"}</div>
                    <div><b>Experience:</b> {viewingMember.workoutExperience || "None"}</div>
                    <div style={{ gridColumn: "1 / -1" }}>
                      <b>Medical Conditions:</b>{" "}
                      <span style={{ color: "#d32f2f" }}>{viewingMember.medicalConditions || "None reported"}</span>
                    </div>
                    <div style={{ gridColumn: "1 / -1" }}>
                      <b>Injuries & Restrictions:</b>{" "}
                      <span style={{ color: "#e65100" }}>{viewingMember.injuries || "None reported"}</span>
                    </div>
                    <div style={{ gridColumn: "1 / -1" }}>
                      <b>Allergies:</b> {viewingMember.allergies || "None reported"}
                    </div>
                  </div>
                  <div style={{ marginTop: 15 }}>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedMember(viewingMember._id);
                        setTab("section");
                        handleGeneratePlan(viewingMember._id);
                      }}
                      style={{ background: "#2e7d32", color: "#fff", fontWeight: "bold" }}
                    >
                      Generate New Plan for {viewingMember.name}
                    </button>
                  </div>
                </div>
              )}

              <table>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Name</th>
                    <th>Mobile</th>
                    <th>Fitness Goal</th>
                    <th>Health / Injuries</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {members.map((m) => (
                    <tr key={m._id}>
                      <td><b>{m.userId}</b></td>
                      <td>{fullName(m)}</td>
                      <td>{m.mobile}</td>
                      <td>{m.fitnessGoal || "-"}</td>
                      <td>
                        {m.injuries && m.injuries !== "None" ? (
                          <span className="badge" style={{ background: "#fff3e0", color: "#e65100" }}>
                            Injury: {m.injuries}
                          </span>
                        ) : (
                          <span className="badge active">Fit</span>
                        )}
                      </td>
                      <td>
                        <button
                          type="button"
                          onClick={() => setViewingMember(m)}
                          style={{ marginRight: 6 }}
                        >
                          View Details
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedMember(m._id);
                            setTab("section");
                            handleGeneratePlan(m._id);
                          }}
                          style={{ background: "#2e7d32", color: "#fff", fontWeight: "bold" }}
                        >
                          Generate Plan
                        </button>
                      </td>
                    </tr>
                  ))}
                  {members.length === 0 && (
                    <tr>
                      <td colSpan="6" style={{ textAlign: "center", padding: 20 }}>
                        No members currently assigned to you
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </>
          )}

          {/* ── MY PLANS TAB (Q3: Read-only plans I approved) ── */}
          {tab === "my_plans" && (
            <div className="card">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <h3>My plans ({isTrainer ? "Workout plans I approved" : "Diet plans & supplements I approved"})</h3>
                {!isTrainer && (
                  <div className="subnav">
                    <button className={myPlanSubTab === "plans" ? "active" : ""} onClick={() => setMyPlanSubTab("plans")}>
                      Diet plans ({myPlans.length})
                    </button>
                    <button className={myPlanSubTab === "supplements" ? "active" : ""} onClick={() => setMyPlanSubTab("supplements")}>
                      Supplement lists ({mySupplements.length})
                    </button>
                  </div>
                )}
              </div>

              {(isTrainer || myPlanSubTab === "plans") && (
                <table>
                  <thead>
                    <tr>
                      <th>Member</th>
                      <th>Version</th>
                      <th>Status</th>
                      <th>Approved On</th>
                      {!isTrainer && <th>Calories Target</th>}
                      <th>Source</th>
                      <th>Health Record</th>
                      <th>View</th>
                    </tr>
                  </thead>
                  <tbody>
                    {myPlans.map((p) => (
                      <tr key={p._id}>
                        <td>{p.member?.name} {p.member?.surname} ({p.member?.userId || "-"})</td>
                        <td>v{p.version || 1}</td>
                        <td><span className={`badge ${p.status}`}>{p.isActive ? "Active" : p.status}</span></td>
                        <td>{p.approvedAt || p.finalizedAt ? new Date(p.approvedAt || p.finalizedAt).toLocaleDateString() : "-"}</td>
                        {!isTrainer && <td>{p.targets?.dailyCalories ? `${p.targets.dailyCalories} kcal` : "-"}</td>}
                        <td>{p.source || "-"}</td>
                        <td>v{p.healthRecordVersion || 1}</td>
                        <td><button onClick={() => setViewItem(viewItem?._id === p._id ? null : p)}>{viewItem?._id === p._id ? "Hide" : "View"}</button></td>
                      </tr>
                    ))}
                    {myPlans.length === 0 && (
                      <tr><td colSpan={isTrainer ? 7 : 8} style={{ textAlign: "center", padding: 16 }}>No records yet</td></tr>
                    )}
                  </tbody>
                </table>
              )}

              {!isTrainer && myPlanSubTab === "supplements" && (
                <table>
                  <thead>
                    <tr>
                      <th>Member</th>
                      <th>Status</th>
                      <th>Approved On</th>
                      <th>Items</th>
                    </tr>
                  </thead>
                  <tbody>
                    {mySupplements.map((s) => (
                      <tr key={s._id}>
                        <td>{s.member?.name} {s.member?.surname} ({s.member?.userId || "-"})</td>
                        <td>{s.status}</td>
                        <td>{s.approvedAt ? new Date(s.approvedAt).toLocaleDateString() : "-"}</td>
                        <td>{s.consultDoctor ? "Consult doctor" : `${(s.items || []).length} items`}</td>
                      </tr>
                    ))}
                    {mySupplements.length === 0 && (
                      <tr><td colSpan="4" style={{ textAlign: "center", padding: 16 }}>No records yet</td></tr>
                    )}
                  </tbody>
                </table>
              )}

              {viewItem && (
                <div style={{ marginTop: 12, padding: 10, background: "#f8f9fa", border: "1px solid #ccc", fontSize: 13 }}>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <b>{viewItem.member?.name} {viewItem.member?.surname} — v{viewItem.version || 1} ({viewItem.status})</b>
                    <button onClick={() => setViewItem(null)}>Close</button>
                  </div>
                  {!isTrainer ? (
                    (viewItem.days || []).map((d) => (
                      <div key={d.day} style={{ marginTop: 6 }}>
                        <b>{d.day} — {d.totalCalories} kcal (P {d.totalProteinG}g / C {d.totalCarbsG}g / F {d.totalFatG}g)</b>
                        {(d.meals || []).map((m) => (
                          <div key={m.mealName} style={{ marginLeft: 10 }}>
                            <em>{m.mealName}:</em> {(m.items || []).map((it) => `${it.food} (${it.quantityGrams}g)`).join("; ")}
                          </div>
                        ))}
                      </div>
                    ))
                  ) : (
                    (viewItem.weeklyPlan || []).map((d) => (
                      <div key={d.day} style={{ marginTop: 6 }}>
                        <b>{d.day}: {d.focus}</b> ({(d.exercises || []).length} exercises)
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          )}

          {/* ── FORMER MEMBERS TAB (Q3/Q4: Frozen read-only handover copies) ── */}
          {tab === "former" && (
            <div className="card">
              <h3>Former members (Read-only copies)</h3>
              <table>
                <thead>
                  <tr>
                    <th>Handover Date</th>
                    <th>Member</th>
                    <th>Transferred To</th>
                    <th>Reason</th>
                    <th>View</th>
                  </tr>
                </thead>
                <tbody>
                  {formerMembers.map((fm) => (
                    <tr key={fm._id}>
                      <td>{fm.asOfDate ? new Date(fm.asOfDate).toLocaleDateString() : "-"}</td>
                      <td>{fm.memberId?.name} {fm.memberId?.surname} ({fm.memberId?.userId || "-"})</td>
                      <td>{fm.toStaffId?.name} {fm.toStaffId?.surname}</td>
                      <td>{fm.reason || "-"}</td>
                      <td><button onClick={() => setViewItem(fm)}>View copy</button></td>
                    </tr>
                  ))}
                  {formerMembers.length === 0 && (
                    <tr><td colSpan="5" style={{ textAlign: "center", padding: 16 }}>No former members yet</td></tr>
                  )}
                </tbody>
              </table>
              {viewItem && viewItem.content && (
                <pre style={{ marginTop: 10, maxHeight: 300, overflow: "auto", background: "#f5f5f5", padding: 10, fontSize: 12 }}>
                  {JSON.stringify(viewItem.content, null, 2)}
                </pre>
              )}
            </div>
          )}

          {/* ── SECTION TAB: WORKOUT / DIET PLANS ── */}
          {tab === "section" && !isTrainer && <DietitianPanel role="dietitian" />}
          {tab === "section" && isTrainer && (
            <>
              <h3>{sectionName} Management</h3>

              {/* Member Workout Plan Change Requests (Trainer Queue) */}
              {isTrainer && planChangeRequests.length > 0 && (
                <div className="card sg-alert-warning">
                  <h4 style={{ margin: "0 0 10px 0", color: "#e65100" }}>
                    Member Workout Plan Change Requests ({planChangeRequests.filter((r) => r.status === "pending").length} Pending)
                  </h4>
                  <table style={{ width: "100%", fontSize: 13, borderCollapse: "collapse" }}>
                    <thead>
                      <tr style={{ background: "#fff3e0", textAlign: "left" }}>
                        <th>Member</th>
                        <th>Reason for Change</th>
                        <th>Requested Date</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {planChangeRequests.map((req) => (
                        <tr key={req._id} style={{ borderBottom: "1px solid #ffe0b2" }}>
                          <td>
                            <b>{req.member?.name} {req.member?.surname}</b> ({req.member?.userId})
                          </td>
                          <td>{req.reason}</td>
                          <td>{new Date(req.createdAt).toLocaleDateString()}</td>
                          <td>
                            <span className={`badge ${req.status}`}>{req.status.toUpperCase()}</span>
                          </td>
                          <td>
                            {req.status === "pending" ? (
                              <div style={{ display: "flex", gap: 6 }}>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedMember(req.member?._id);
                                    handleGeneratePlan(req.member?._id);
                                  }}
                                  style={{ background: "#2e7d32", color: "#fff", fontSize: 12, padding: "4px 8px", fontWeight: "bold" }}
                                >
                                  Generate New Plan
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDismissChangeRequest(req._id)}
                                  style={{ background: "#757575", color: "#fff", fontSize: 12, padding: "4px 8px" }}
                                >
                                  Dismiss
                                </button>
                              </div>
                            ) : (
                              <span style={{ fontSize: 12, color: "#666" }}>
                                {req.status === "fulfilled" ? "Plan Approved & Fulfilled" : "Dismissed"}
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <div style={{ marginBottom: 15 }}>
                <label style={{ display: "inline-block", marginRight: 10 }}>Select Member:</label>
                <select
                  value={selectedMember}
                  onChange={(e) => {
                    setSelectedMember(e.target.value);
                    loadPlans(e.target.value);
                    setEditingPlan(null);
                  }}
                >
                  {members.map((m) => (
                    <option key={m._id} value={m._id}>
                      {fullName(m)} ({m.userId})
                    </option>
                  ))}
                  {members.length === 0 && <option value="">No assigned members</option>}
                </select>
                {isTrainer && selectedMember && (
                  <button
                    type="button"
                    onClick={() => handleGeneratePlan(selectedMember)}
                    disabled={!openPlanRequest || aiLoading}
                    title={!openPlanRequest ? "No plan request from this member. The member must send a request first." : ""}
                    style={{
                      marginLeft: 15,
                      background: openPlanRequest ? "#2e7d32" : "#9e9e9e",
                      color: "#fff",
                      fontWeight: "bold",
                      padding: "8px 14px",
                      cursor: openPlanRequest ? "pointer" : "not-allowed",
                    }}
                  >
                    {aiLoading ? "Generating New Plan..." : "Generate New Plan"}
                  </button>
                )}
              </div>

              {/* Plan Request Notification Banner (§F2) */}
              {isTrainer && selectedMember && (
                <div style={{ marginBottom: 15 }}>
                  {openPlanRequest ? (
                    <div style={{ background: "#e3f2fd", border: "1px solid #90caf9", padding: "10px 14px", borderRadius: 4, fontSize: 13, color: "#0d47a1" }}>
                      <b>Plan requested:</b> {openPlanRequest.kind || "New plan"} ({openPlanRequest.requestedAt ? new Date(openPlanRequest.requestedAt).toLocaleDateString() : "Pending"})
                      {openPlanRequest.note && <span> — <em>"{openPlanRequest.note}"</em></span>}
                    </div>
                  ) : (
                    <div style={{ background: "#fff3e0", border: "1px solid #ffe082", padding: "10px 14px", borderRadius: 4, fontSize: 13, color: "#e65100" }}>
                      <b>No plan request from this member. The member must send a request first.</b>
                      {activePlan && (
                        <div style={{ marginTop: 4, color: "#5d4037" }}>
                          Locked. The member must send a new request to change this plan.
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* ML Workout Plan Inspector & Interactive Editor — Single Current Draft Panel (§F3) */}
              {isTrainer && editingPlan && (
                <div className="card">
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <h4 style={{ margin: 0, color: "#2e7d32" }}>
                      {editingPlan.status === "Draft" ? "Current Draft" : "Workout Plan Inspector"} — v{editingPlan.version || 1} ({editingPlan.status?.toUpperCase()})
                    </h4>
                    <button type="button" onClick={() => setEditingPlan(null)} style={{ fontSize: 12 }}>
                      Close Inspector
                    </button>
                  </div>

                  {/* B4 Explainability Banner */}
                  <div style={{ background: "#e8eaf6", border: "1px solid #c5cae9", padding: "10px 14px", borderRadius: 4, margin: "12px 0", fontSize: 13, color: "#1a237e" }}>
                    <b>ML Plan Explanation:</b> Based on health record v{editingPlan.healthRecordVersion || editingPlan.inputSnapshot?.healthRecordVersion || 1} · Goal: {editingPlan.inputSnapshot?.fitnessGoal || "General Fitness"} · Level: {editingPlan.inputSnapshot?.fitnessLevel || "Intermediate"} · Injuries avoided: {editingPlan.inputSnapshot?.injuries?.length > 0 ? (Array.isArray(editingPlan.inputSnapshot.injuries) ? editingPlan.inputSnapshot.injuries.join(", ") : editingPlan.inputSnapshot.injuries) : "None reported"} · Weight trend: {editingPlan.inputSnapshot?.weightTrendSlope !== undefined ? `${editingPlan.inputSnapshot.weightTrendSlope} kg/month` : "0.0 kg/month"} · Split: {editingPlan.splitType || "Routine"} · Similarity to previous: {editingPlan.similarityToPrevious !== undefined && editingPlan.similarityToPrevious > 0 ? `${Math.round(editingPlan.similarityToPrevious * 100)}%` : "Initial plan"}
                  </div>

                  {editingPlan.status === "Approved" && (
                    <div style={{ background: "#e8f5e9", border: "1px solid #81c784", padding: "8px 12px", borderRadius: 4, marginBottom: 12, fontSize: 13, color: "#2e7d32" }}>
                      <b>This plan is Approved & Active.</b> Member sees this routine in their app.
                    </div>
                  )}

                  {/* Day by Day Mon - Sat Editor */}
                  <div style={{ maxHeight: 420, overflowY: "auto", border: "1px solid #ddd", padding: 10, background: "#fafafa", borderRadius: 4 }}>
                    <b style={{ display: "block", marginBottom: 8, color: "#333" }}>
                      Weekly Routine (Modify Exercises, Equipment & Coaching Guidance):
                    </b>
                    {editingPlan.weeklyPlan?.map((day, dayIdx) => (
                      <div key={dayIdx} style={{ marginBottom: 15, padding: 10, background: "#fff", border: "1px solid #e0e0e0", borderRadius: 6 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid #eee", paddingBottom: 6, marginBottom: 8 }}>
                          <span style={{ fontWeight: "bold", color: "#1976d2", fontSize: 14 }}>
                            {day.day} — {day.focus}
                          </span>
                          {editingPlan.status === "Draft" && (
                            <button
                              type="button"
                              onClick={() => handleAddExercise(dayIdx)}
                              style={{ fontSize: 11, padding: "2px 8px", background: "#e3f2fd", color: "#1565c0", border: "1px solid #90caf9" }}
                            >
                              + Add Exercise
                            </button>
                          )}
                        </div>

                        {(!day.exercises || day.exercises.length === 0) ? (
                          <div style={{ padding: "10px 14px", background: "#f8f9fa", borderRadius: 4, color: "#666", fontStyle: "italic", fontSize: 13 }}>
                            Rest day — Rest and recovery
                          </div>
                        ) : (
                          <table style={{ width: "100%", fontSize: 12, borderCollapse: "collapse" }}>
                            <thead>
                              <tr style={{ background: "#f5f5f5", textAlign: "left" }}>
                                <th>Exercise Name</th>
                                <th>Equipment</th>
                                <th style={{ width: 60 }}>Sets</th>
                                <th style={{ width: 60 }}>Reps</th>
                                <th style={{ width: 70 }}>Rest (s)</th>
                                <th>Coaching Guidance</th>
                                {editingPlan.status === "Draft" && <th style={{ width: 40 }}>Action</th>}
                              </tr>
                            </thead>
                            <tbody>
                              {day.exercises?.map((ex, exIdx) => (
                                <tr key={exIdx} style={{ borderBottom: "1px solid #f0f0f0" }}>
                                  <td>
                                    {editingPlan.status === "Draft" ? (
                                      <select
                                        value={ex.name}
                                        onChange={(e) => handleUpdateExercise(dayIdx, exIdx, "name", e.target.value)}
                                        style={{ width: "98%", padding: 3, fontSize: 12 }}
                                      >
                                        {availableExercises.map((ename) => (
                                          <option key={ename} value={ename}>
                                            {ename}
                                          </option>
                                        ))}
                                        {!availableExercises.includes(ex.name) && (
                                          <option value={ex.name}>{ex.name}</option>
                                        )}
                                      </select>
                                    ) : (
                                      <b>{ex.name}</b>
                                    )}
                                  </td>
                                  <td>
                                    {editingPlan.status === "Draft" ? (
                                      <select
                                        value={ex.equipment || "No equipment"}
                                        onChange={(e) => handleUpdateExercise(dayIdx, exIdx, "equipment", e.target.value)}
                                        style={{ width: "98%", padding: 3, fontSize: 11 }}
                                      >
                                        {CONTROLLED_EQUIPMENT.map((eq) => (
                                          <option key={eq} value={eq}>
                                            {eq}
                                          </option>
                                        ))}
                                        {!CONTROLLED_EQUIPMENT.includes(ex.equipment) && ex.equipment && (
                                          <option value={ex.equipment}>{ex.equipment}</option>
                                        )}
                                      </select>
                                    ) : (
                                      <span className="badge" style={{ background: "#e3f2fd", color: "#1565c0", fontSize: 11 }}>
                                        {ex.equipment || "No equipment"}
                                      </span>
                                    )}
                                  </td>
                                  <td>
                                    {editingPlan.status === "Draft" ? (
                                      <input
                                        type="number"
                                        min="1"
                                        value={ex.sets}
                                        onChange={(e) => handleUpdateExercise(dayIdx, exIdx, "sets", e.target.value)}
                                        style={{ width: 45, padding: 3, fontSize: 12 }}
                                      />
                                    ) : (
                                      ex.sets
                                    )}
                                  </td>
                                  <td>
                                    {editingPlan.status === "Draft" ? (
                                      <input
                                        type="number"
                                        min="1"
                                        value={ex.reps}
                                        onChange={(e) => handleUpdateExercise(dayIdx, exIdx, "reps", e.target.value)}
                                        style={{ width: 45, padding: 3, fontSize: 12 }}
                                      />
                                    ) : (
                                      ex.reps
                                    )}
                                  </td>
                                  <td>
                                    {editingPlan.status === "Draft" ? (
                                      <input
                                        type="number"
                                        min="0"
                                        step="5"
                                        value={ex.restSeconds}
                                        onChange={(e) => handleUpdateExercise(dayIdx, exIdx, "restSeconds", e.target.value)}
                                        style={{ width: 55, padding: 3, fontSize: 12 }}
                                      />
                                    ) : (
                                      `${ex.restSeconds || 60}s`
                                    )}
                                  </td>
                                  <td>
                                    {editingPlan.status === "Draft" ? (
                                      <select
                                        value={
                                          (coachingCues && coachingCues[ex.name] === ex.notes) || STANDARD_COACHING_CUES.includes(ex.notes)
                                            ? ex.notes
                                            : ex.notes ? "__custom__" : (coachingCues?.[ex.name] || "")
                                        }
                                        onChange={(e) => {
                                          const val = e.target.value;
                                          if (val === "__custom__") {
                                            handleUpdateExercise(dayIdx, exIdx, "notes", "Custom cue");
                                          } else {
                                            handleUpdateExercise(dayIdx, exIdx, "notes", val);
                                          }
                                        }}
                                        style={{ width: "98%", padding: 3, fontSize: 11 }}
                                      >
                                        {coachingCues?.[ex.name] && (
                                          <option value={coachingCues[ex.name]}>
                                            ML Cue: {coachingCues[ex.name]}
                                          </option>
                                        )}
                                        {STANDARD_COACHING_CUES.map((cue) => (
                                          <option key={cue} value={cue}>
                                            {cue}
                                          </option>
                                        ))}
                                        <option value="__custom__">Custom Manual Cue...</option>
                                      </select>
                                    ) : (
                                      <span style={{ fontSize: 11, color: "#555" }}>{ex.notes || "-"}</span>
                                    )}
                                    {editingPlan.status === "Draft" && ex.notes && !STANDARD_COACHING_CUES.includes(ex.notes) && coachingCues?.[ex.name] !== ex.notes && (
                                      <input
                                        value={ex.notes}
                                        placeholder="Type custom advice"
                                        onChange={(e) => handleUpdateExercise(dayIdx, exIdx, "notes", e.target.value)}
                                        style={{ width: "95%", padding: 2, fontSize: 11, marginTop: 4 }}
                                      />
                                    )}
                                  </td>
                                  {editingPlan.status === "Draft" && (
                                    <td>
                                      <button
                                        type="button"
                                        onClick={() => handleRemoveExercise(dayIdx, exIdx)}
                                        className="sg-btn-danger sg-btn-icon"
                                        title="Remove exercise"
                                        aria-label="Remove exercise"
                                      >
                                        <Icon name="x" size={16} />
                                      </button>
                                    </td>
                                  )}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Trainer Notes & Actions */}
                  <div style={{ marginTop: 12 }}>
                    <label style={{ fontSize: 13, fontWeight: "bold" }}>
                      Trainer Notes & Advice for Member:
                      <input
                        placeholder="e.g. Focus on keeping elbows tucked during bench press."
                        value={trainerNotesInput}
                        disabled={editingPlan.status !== "Draft"}
                        onChange={(e) => setTrainerNotesInput(e.target.value)}
                        style={{ marginTop: 4, width: "100%", padding: 6 }}
                      />
                    </label>

                    <div style={{ display: "flex", gap: 10, marginTop: 12, flexWrap: "wrap" }}>
                      {editingPlan.status === "Draft" && (
                        <>
                          <button
                            type="button"
                            disabled={saveLoading}
                            onClick={handleSaveDraft}
                            style={{ background: "#1976d2", color: "#fff", padding: "8px 14px" }}
                          >
                            {saveLoading ? "Saving..." : "Save Draft Changes"}
                          </button>
                          <button
                            type="button"
                            disabled={aiLoading}
                            onClick={() => handleApprovePlan(editingPlan._id)}
                            style={{
                              background: "#2e7d32",
                              color: "#fff",
                              fontWeight: "bold",
                              padding: "8px 14px",
                            }}
                          >
                            {aiLoading ? "Approving..." : "Approve Plan"}
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => setEditingPlan(null)}
                        style={{ background: "#757575", color: "#fff", padding: "8px 14px" }}
                      >
                        Close
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {selectedMember && (
                <>
                  {!isTrainer && (
                    <form className="card" onSubmit={handleCreatePlan} style={{ width: "100%", maxWidth: 650 }}>
                      <b>Create New Diet Plan</b>
                      <p style={{ fontSize: 12, color: "#666" }}>
                        Enter meal items one per line in format: Food Name, Portion, Calories, Protein (e.g. Brown Rice, 1 cup, 215, 5)
                      </p>
                      <textarea
                        rows={4}
                        placeholder="Oats with Berries, 1 cup, 250, 8\nGrilled Chicken Salad, 200g, 350, 40"
                        value={newPlanText}
                        onChange={(e) => setNewPlanText(e.target.value)}
                        style={{ padding: 8, fontFamily: "monospace", fontSize: 13, border: "1px solid #bbb", borderRadius: 4 }}
                        required
                      />
                      <label>
                        Notes & Guidance:
                        <input
                          placeholder="Hydrate well, rest on weekends"
                          value={newPlanNotes}
                          onChange={(e) => setNewPlanNotes(e.target.value)}
                        />
                      </label>
                      <div style={{ marginTop: 8 }}>
                        <button type="submit">Submit Plan</button>
                      </div>
                    </form>
                  )}

                  <h4>Existing Plans for Member (History & Previous Copies Preserved)</h4>
                  <table>
                    <thead>
                      <tr>
                        <th>Version</th>
                        <th>Created Date</th>
                        <th>Status</th>
                        <th>Engine & Health Record</th>
                        <th>Similarity</th>
                        <th>Notes</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {plans.map((p) => (
                        <tr key={p._id}>
                          <td>
                            <b>v{p.version || 1}</b>
                          </td>
                          <td>{p.createdAt ? new Date(p.createdAt).toLocaleDateString() : "-"}</td>
                          <td>
                            <span
                              className="badge"
                              style={{
                                background:
                                  p.status === "Approved" || p.status === "approved"
                                    ? "#e8f5e9"
                                    : p.status === "Draft"
                                      ? "#fff3e0"
                                      : "#f5f5f5",
                                color:
                                  p.status === "Approved" || p.status === "approved"
                                    ? "#2e7d32"
                                    : p.status === "Draft"
                                      ? "#e65100"
                                      : "#757575",
                                fontWeight: "bold",
                              }}
                            >
                              {p.status}
                              {p.isActive && " (Active)"}
                            </span>
                          </td>
                          <td>
                            <span style={{ fontSize: 12, color: "#333" }}>
                              ML v{p.modelVersion || "2.1.0"} · Health v{p.healthRecordVersion || 1}
                            </span>
                          </td>
                          <td>
                            <span style={{ fontSize: 12, color: "#555" }}>
                              {p.similarityToPrevious !== undefined && p.similarityToPrevious > 0
                                ? `${Math.round(p.similarityToPrevious * 100)}%`
                                : "Initial plan"}
                            </span>
                          </td>
                          <td>{p.notes || "-"}</td>
                          <td className="actions">
                            {p.status === "Draft" ? (
                              <div style={{ display: "flex", gap: 6 }}>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingPlan(p);
                                    setTrainerNotesInput(p.notes || "");
                                  }}
                                  style={{ fontSize: 12, background: "#1976d2", color: "#fff", padding: "4px 8px" }}
                                >
                                  Inspect / Edit Draft
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleApprovePlan(p._id)}
                                  style={{ fontSize: 12, background: "#2e7d32", color: "#fff", padding: "4px 8px", fontWeight: "bold" }}
                                >
                                  Approve
                                </button>
                              </div>
                            ) : (
                              <div style={{ display: "flex", gap: 6 }}>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingPlan(p);
                                    setTrainerNotesInput(p.notes || "");
                                  }}
                                  style={{ fontSize: 12, background: "#616161", color: "#fff", padding: "4px 8px" }}
                                >
                                  View Routine
                                </button>
                                {!isTrainer && p.status !== "approved" && (
                                  <button
                                    type="button"
                                    onClick={() => handleFinalizePlan(p._id)}
                                    style={{ fontSize: 12, background: "#2e7d32", color: "#fff", padding: "4px 8px" }}
                                  >
                                    Finalize
                                  </button>
                                )}
                              </div>
                            )}
                          </td>
                        </tr>
                      ))}
                      {plans.length === 0 && (
                        <tr>
                          <td colSpan="7" className="sg-empty">
                            No plans created yet for this member. Click "Generate New Plan" above.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
