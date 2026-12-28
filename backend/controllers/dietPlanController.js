const DietPlan = require("../models/DietPlan");
const DietRequest = require("../models/DietRequest");
const DietFingerprint = require("../models/DietFingerprint");
const SupplementSuggestion = require("../models/SupplementSuggestion");
const SupplementRequest = require("../models/SupplementRequest");
const HealthRecord = require("../models/HealthRecord");
const WorkoutPlan = require("../models/WorkoutPlan");
const User = require("../models/User");
const { asyncHandler, httpError } = require("../helper/utils");
const { callMLService } = require("../helper/mlClient");
const { notify } = require("../helper/notify");
const {
  validateMealsAgainstSafety,
  validateSupplementsAgainstSafety,
  recomputePlanTotals,
  generateSupplementSuggestions,
} = require("../helper/dietSafety");

const MAX_FINGERPRINTS = 5;
const SUPPLEMENT_COOLDOWN_MS = 24 * 60 * 60 * 1000;

async function buildMemberSnapshot(memberId) {
  const member = await User.findById(memberId).select("name surname userId dob dateOfBirth gender assignedDietitian assignedTrainer shiftPeriod dietPreference allergies medicalConditions injuries height weight fitnessLevel workoutExperience fitnessGoal");
  if (!member) throw httpError(404, "Member not found");

  const health = await HealthRecord.findOne({ memberId, isCurrent: true }).sort({ version: -1 });
  const activeWorkout = await WorkoutPlan.findOne({ member: memberId, status: { $in: ["Approved", "approved"] }, isActive: true });

  let age = 25;
  const dobVal = member.dob || member.dateOfBirth;
  if (dobVal) {
    const diff = Date.now() - new Date(dobVal).getTime();
    age = Math.max(12, Math.floor(diff / (365.25 * 24 * 3600 * 1000)));
  }

  const heightCm = Number(health?.heightCm || member.height || 170);
  const weightKg = Number(health?.weightKg || member.weight || 70);
  const bmi = heightCm > 0 ? Number((weightKg / ((heightCm / 100) ** 2)).toFixed(1)) : null;

  let trainingDays = 6;
  const wpDays = activeWorkout?.weeklyPlan || activeWorkout?.days || [];
  if (wpDays.length) {
    const activeDays = wpDays.filter((d) => d.exercises && d.exercises.length > 0).length;
    if (activeDays > 0) trainingDays = activeDays;
  }

  const rawDietPref = String(health?.dietPreference || member.dietPreference || "vegetarian").toLowerCase().replace(/_/g, "-");
  const rawConditions = (health?.conditions && health.conditions.length)
    ? health.conditions.filter((c) => !c.status || c.status === "active").map((c) => (typeof c === "string" ? c : c.name))
    : (member.medicalConditions ? String(member.medicalConditions).split(",").map((s) => s.trim()).filter(Boolean) : []);
  const rawAllergies = (health?.allergies && health.allergies.length)
    ? health.allergies
    : (member.allergies ? String(member.allergies).split(",").map((s) => s.trim()).filter(Boolean) : []);
  const rawInjuries = (health?.injuries && health.injuries.length)
    ? health.injuries
    : (member.injuries ? [member.injuries] : []);

  return {
    member,
    health,
    activeWorkout,
    snapshot: {
      age,
      gender: member.gender || "male",
      heightCm,
      weightKg,
      bmi,
      bodyFatPercent: health?.bodyFatPct ?? null,
      goal: health?.goal || member.fitnessGoal || "general_fitness",
      dietPreference: rawDietPref,
      dietaryRestrictions: health?.dietaryRestrictions || [],
      allergies: rawAllergies,
      medicalConditions: rawConditions,
      injuries: rawInjuries,
      trainingDays,
      onMedication: Boolean(health?.onMedication) || rawConditions.some((c) => String(c).toLowerCase().includes("medication")),
    },
    healthRecordVersion: health?.version || 1,
  };
}

async function ensureDietitianOwnsMember(dietitianId, memberId) {
  const member = await User.findById(memberId).select("assignedDietitian role");
  if (!member || member.role !== "member") throw httpError(404, "Member not found");
  if (String(member.assignedDietitian || "") !== String(dietitianId)) {
    throw httpError(403, "This member is not assigned to you.");
  }
  return member;
}

async function getOpenRequestForMember(memberId, dietitianId) {
  const filter = { member: memberId, status: "Open" };
  if (dietitianId) filter.dietitian = dietitianId;
  return DietRequest.findOne(filter).sort({ createdAt: -1 });
}

async function saveFingerprintAndTrim(memberId, foodIds) {
  if (!foodIds || !foodIds.length) return;
  await DietFingerprint.create({ member: memberId, foodIds });
  const all = await DietFingerprint.find({ member: memberId }).sort({ createdAt: -1 }).select("_id");
  if (all.length > MAX_FINGERPRINTS) {
    const toDelete = all.slice(MAX_FINGERPRINTS).map((d) => d._id);
    await DietFingerprint.deleteMany({ _id: { $in: toDelete } });
  }
}

async function getPreviousFingerprints(memberId) {
  const approved = await DietPlan.find({ member: memberId, status: { $in: ["approved", "archived"] } })
    .select("foodIds")
    .lean();
  const fps = await DietFingerprint.find({ member: memberId })
    .sort({ createdAt: -1 })
    .limit(MAX_FINGERPRINTS)
    .select("foodIds")
    .lean();
  const out = [];
  for (const p of approved) if (p.foodIds?.length) out.push(p.foodIds);
  for (const f of fps) if (f.foodIds?.length) out.push(f.foodIds);
  return out;
}

// ── Member endpoints ──────────────────────────────────────────────────────────

// GET /api/diet-plans/my — member sees active approved plan
exports.getMyPlan = asyncHandler(async (req, res) => {
  const plan = await DietPlan.findOne({ member: req.user._id, status: "approved", isActive: true })
    .populate("dietitian", "name surname")
    .sort({ finalizedAt: -1, createdAt: -1 });
  res.json({ plan });
});

exports.getMyApprovedPlan = exports.getMyPlan;

// GET /api/diet-plans/my/history — member read-only past plans
exports.getMyHistory = asyncHandler(async (req, res) => {
  const plans = await DietPlan.find({ member: req.user._id, status: { $in: ["approved", "archived"] } })
    .populate("dietitian", "name surname")
    .sort({ finalizedAt: -1, createdAt: -1 });
  res.json({ count: plans.length, plans });
});

// GET /api/diet-plans/my/requests — member diet requests
exports.getMyRequests = asyncHandler(async (req, res) => {
  const requests = await DietRequest.find({ member: req.user._id })
    .populate("dietitian", "name surname")
    .sort({ createdAt: -1 });
  res.json({ count: requests.length, requests });
});

// POST /api/diet-plans/requests — member requests a new diet plan
exports.createDietRequest = asyncHandler(async (req, res) => {
  const member = await User.findById(req.user._id).select("assignedDietitian");
  if (!member?.assignedDietitian) {
    throw httpError(400, "No dietitian is assigned to you yet.");
  }
  const existing = await DietRequest.findOne({ member: req.user._id, status: "Open" });
  if (existing) {
    return res.status(409).json({
      message: "You already have an open diet request. You can send a new one after your new diet plan is approved.",
      request: existing,
    });
  }
  const request = await DietRequest.create({
    member: req.user._id,
    dietitian: member.assignedDietitian,
    kind: req.body.kind || "new_plan",
    note: req.body.note || "",
    status: "Open",
  });
  res.status(201).json({ request });
});

// POST /api/diet-plans/supplements/suggest — DISABLED for members (M2: dietitian-driven only)
exports.suggestSupplements = asyncHandler(async (_req, _res) => {
  throw httpError(403, "Supplements must be requested and reviewed by your dietitian. Please use Request supplements.");
});

// POST /api/diet-plans/supplement-requests — member sends separate SupplementRequest
exports.createSupplementRequest = asyncHandler(async (req, res) => {
  const member = await User.findById(req.user._id).select("name surname assignedDietitian");
  if (!member?.assignedDietitian) {
    throw httpError(400, "Dietitian not assigned yet");
  }
  const existing = await SupplementRequest.findOne({ memberId: req.user._id, status: "Open" });
  if (existing) {
    return res.status(409).json({
      message: "You already have an open supplement request. You can send a new one after your dietitian completes it.",
      request: existing,
    });
  }
  const request = await SupplementRequest.create({
    memberId: req.user._id,
    dietitianId: member.assignedDietitian,
    note: req.body.note || "",
    medicationFlag: Boolean(req.body.medicationFlag),
    pregnantOrBreastfeeding: req.body.pregnantOrBreastfeeding || "not_applicable",
    otherHealthNote: req.body.otherHealthNote || "",
    status: "Open",
  });
  await notify({
    userId: member.assignedDietitian,
    role: "dietitian",
    type: "supplement_request",
    title: "Supplements requested",
    body: `Supplements requested by ${member.name} ${member.surname || ""}`.trim(),
    relatedId: request._id,
  });
  res.status(201).json({ request });
});

// GET /api/diet-plans/my/supplement-requests — member sees own supplement requests
exports.getMySupplementRequests = asyncHandler(async (req, res) => {
  const requests = await SupplementRequest.find({ memberId: req.user._id })
    .populate("dietitianId", "name surname")
    .sort({ createdAt: -1 });
  res.json({ count: requests.length, requests });
});

// GET /api/diet-plans/my/supplements — member sees ONLY approved/archived supplement suggestions
exports.getMySupplements = asyncHandler(async (req, res) => {
  const suggestions = await SupplementSuggestion.find({
    member: req.user._id,
    status: { $in: ["Approved", "Archived"] },
  }).sort({ approvedAt: -1, createdAt: -1 });
  res.json({ count: suggestions.length, suggestions });
});

// POST /api/diet-plans/member/:memberId/supplements/generate — dietitian generates Draft for Open SupplementRequest
exports.generateSupplementDraft = asyncHandler(async (req, res) => {
  if (req.user.role !== "dietitian") {
    throw httpError(403, "Only the assigned dietitian can generate supplement suggestions.");
  }
  const memberId = req.params.memberId;
  await ensureDietitianOwnsMember(req.user._id, memberId);
  const openReq = await SupplementRequest.findOne({ memberId, dietitianId: req.user._id, status: "Open" });
  if (!openReq) {
    throw httpError(403, "No open supplement request from this member. The member must send a request first.");
  }

  const { snapshot, healthRecordVersion } = await buildMemberSnapshot(memberId);
  const approvedDiet = await DietPlan.findOne({ member: memberId, status: "approved", isActive: true });
  const generated = generateSupplementSuggestions(snapshot, approvedDiet, {
    medicationFlag: openReq.medicationFlag,
    pregnantOrBreastfeeding: openReq.pregnantOrBreastfeeding,
  });

  // One draft per request: replace previous draft
  await SupplementSuggestion.deleteMany({ member: memberId, requestId: openReq._id, status: "Draft" });

  const draft = await SupplementSuggestion.create({
    member: memberId,
    requestId: openReq._id,
    dietitianId: req.user._id,
    status: "Draft",
    source: "rule_catalog",
    healthRecordVersion,
    inputSnapshot: snapshot,
    ...generated,
  });
  res.status(201).json({ suggestion: draft });
});

// PUT /api/diet-plans/supplements/:id — dietitian edits Draft supplement suggestion
exports.updateSupplementDraft = asyncHandler(async (req, res) => {
  if (req.user.role !== "dietitian") {
    throw httpError(403, "Only the assigned dietitian can edit supplement suggestions.");
  }
  const sug = await SupplementSuggestion.findById(req.params.id);
  if (!sug) throw httpError(404, "Supplement suggestion not found");
  await ensureDietitianOwnsMember(req.user._id, sug.member);
  if (sug.status !== "Draft") {
    throw httpError(403, "Locked. Approved or archived supplement suggestions cannot be edited.");
  }
  const openReq = await SupplementRequest.findOne({ _id: sug.requestId, dietitianId: req.user._id, status: "Open" });
  if (!openReq) {
    throw httpError(403, "No open supplement request for this draft.");
  }

  if (req.body.items !== undefined) {
    const { snapshot } = await buildMemberSnapshot(sug.member);
    const err = validateSupplementsAgainstSafety(req.body.items, snapshot);
    if (err) throw httpError(400, err);
    sug.items = req.body.items;
  }
  if (req.body.note !== undefined) sug.note = req.body.note;
  await sug.save();
  res.json({ suggestion: sug });
});

// PUT /api/diet-plans/supplements/:id/approve — dietitian approves Draft & archives previous
exports.approveSupplementDraft = asyncHandler(async (req, res) => {
  if (req.user.role !== "dietitian") {
    throw httpError(403, "Only the assigned dietitian can approve supplement suggestions.");
  }
  const sug = await SupplementSuggestion.findById(req.params.id);
  if (!sug) throw httpError(404, "Supplement suggestion not found");
  await ensureDietitianOwnsMember(req.user._id, sug.member);
  if (sug.status !== "Draft") {
    throw httpError(403, "Already approved or archived.");
  }
  const openReq = await SupplementRequest.findOne({ _id: sug.requestId, dietitianId: req.user._id, status: "Open" });
  if (!openReq) {
    throw httpError(403, "No open supplement request for this draft.");
  }

  const { snapshot } = await buildMemberSnapshot(sug.member);
  const err = validateSupplementsAgainstSafety(sug.items, snapshot);
  if (err) throw httpError(400, err);

  await SupplementSuggestion.updateMany(
    { member: sug.member, status: "Approved", _id: { $ne: sug._id } },
    { $set: { status: "Archived" } }
  );
  sug.status = "Approved";
  sug.approvedAt = new Date();
  await sug.save();

  openReq.status = "Completed";
  openReq.completedAt = new Date();
  openReq.supplementSuggestionId = sug._id;
  await openReq.save();

  await notify({
    userId: sug.member,
    role: "member",
    type: "supplement_approved",
    title: "Your supplement suggestions are ready",
    body: sug.consultDoctor
      ? "Please consult your doctor or dietitian before taking supplements."
      : "Your dietitian approved your supplement suggestions.",
    relatedId: sug._id,
  });

  res.json({ suggestion: sug, completedRequest: openReq });
});

// ── Dietitian & Owner endpoints ───────────────────────────────────────────────

// GET /api/diet-plans/my-members — dietitian's assigned members with open request info
exports.getDietitianMembers = asyncHandler(async (req, res) => {
  const filter = req.user.role === "owner" ? { role: "member" } : { role: "member", assignedDietitian: req.user._id };
  const members = await User.find(filter)
    .select("name surname userId shiftPeriod assignedDietitian assignedTrainer")
    .sort({ shiftPeriod: 1, name: 1 })
    .lean();

  const memberIds = members.map((m) => m._id);
  const openRequests = await DietRequest.find({ member: { $in: memberIds }, status: "Open" }).lean();
  const openSupRequests = await SupplementRequest.find({ memberId: { $in: memberIds }, status: "Open" }).lean();
  const reqByMember = {};
  for (const r of openRequests) reqByMember[String(r.member)] = r;
  const supReqByMember = {};
  for (const r of openSupRequests) supReqByMember[String(r.memberId)] = r;

  const enriched = members.map((m) => ({
    ...m,
    openDietRequest: reqByMember[String(m._id)] || null,
    openSupplementRequest: supReqByMember[String(m._id)] || null,
  }));
  res.json({ count: enriched.length, members: enriched });
});

// GET /api/diet-plans/member/:memberId/overview — read-only profile, health, workout, single current draft, approved history, supplements
exports.getMemberOverview = asyncHandler(async (req, res) => {
  const memberId = req.params.memberId;
  if (req.user.role === "dietitian") {
    await ensureDietitianOwnsMember(req.user._id, memberId);
  }
  const { member, health, activeWorkout, snapshot, healthRecordVersion } = await buildMemberSnapshot(memberId);
  const healthHistory = await HealthRecord.find({ memberId }).sort({ version: -1 }).limit(10);
  const openRequest = await getOpenRequestForMember(memberId, req.user.role === "dietitian" ? req.user._id : null);
  const currentDraft = await DietPlan.findOne({ member: memberId, status: { $in: ["draft", "pending", "under_review"] } }).sort({ createdAt: -1 });
  const approvedHistory = await DietPlan.find({ member: memberId, status: { $in: ["approved", "archived"] } })
    .populate("dietitian", "name surname")
    .sort({ finalizedAt: -1, createdAt: -1 });
  const openSupplementRequest = await SupplementRequest.findOne(
    req.user.role === "dietitian"
      ? { memberId, dietitianId: req.user._id, status: "Open" }
      : { memberId, status: "Open" }
  ).sort({ createdAt: -1 });
  const currentSupplementDraft = openSupplementRequest
    ? await SupplementSuggestion.findOne({ member: memberId, requestId: openSupplementRequest._id, status: "Draft" }).sort({ createdAt: -1 })
    : null;
  const supplements = await SupplementSuggestion.find({ member: memberId, status: { $in: ["Approved", "Archived"] } }).sort({ approvedAt: -1, createdAt: -1 }).limit(10);

  // R2: Earlier records (handover copies, weight logs, diet logs, weekly adherence reports)
  const HandoverRecord = require("../models/HandoverRecord");
  const WeightLog = require("../models/WeightLog");
  const DietLog = require("../models/DietLog");
  const AdherenceReport = require("../models/AdherenceReport");
  const handoverFilter = { memberId, kind: "dietitian" };
  if (req.user.role === "dietitian") handoverFilter.toStaffId = req.user._id;
  const [handovers, weights, dietLogs, adherenceReports] = await Promise.all([
    HandoverRecord.find(handoverFilter).populate("fromStaffId", "name surname").sort({ asOfDate: -1 }).lean(),
    WeightLog.find({ memberId }).sort({ date: -1 }).limit(12).lean(),
    DietLog.find({ memberId }).sort({ date: -1 }).limit(30).lean(),
    AdherenceReport.find({ memberId }).sort({ weekStart: -1 }).limit(12).lean(),
  ]);

  res.json({
    member,
    health,
    healthHistory,
    healthRecordVersion,
    snapshot,
    activeWorkout,
    openRequest,
    openSupplementRequest,
    currentDraft,
    currentSupplementDraft,
    approvedHistory,
    supplements,
    handovers,
    weights,
    dietLogs,
    adherenceReports,
  });
});

// POST /api/diet-plans/member/:memberId/generate — dietitian generates single draft via ML service
exports.generateDietDraft = asyncHandler(async (req, res) => {
  if (req.user.role === "owner") {
    throw httpError(403, "Owner has read-only access to plans.");
  }
  if (req.user.role !== "dietitian") {
    throw httpError(403, "Only the assigned dietitian can generate diet plans.");
  }
  const memberId = req.params.memberId;
  await ensureDietitianOwnsMember(req.user._id, memberId);
  const openReq = await getOpenRequestForMember(memberId, req.user._id);
  if (!openReq) {
    throw httpError(403, "No diet request from this member. The member must send a request first.");
  }

  const { snapshot, healthRecordVersion } = await buildMemberSnapshot(memberId);
  const previousFingerprints = await getPreviousFingerprints(memberId);

  const mlResult = await callMLService("/generate-diet", {
    memberSnapshot: snapshot,
    previousFingerprints,
    seed: req.body.seed ?? null,
  });
  if (!mlResult) {
    throw httpError(503, "Recommendation service is not running");
  }

  // Hard server-side safety check after ML
  const safetyErr = validateMealsAgainstSafety(mlResult.days, snapshot);
  if (safetyErr) {
    throw httpError(400, safetyErr);
  }

  // Fingerprint & delete previous unapproved draft(s)
  const oldDrafts = await DietPlan.find({
    member: memberId,
    status: { $in: ["draft", "pending", "under_review"] },
  });
  for (const d of oldDrafts) {
    await saveFingerprintAndTrim(memberId, d.foodIds);
  }
  await DietPlan.deleteMany({
    member: memberId,
    status: { $in: ["draft", "pending", "under_review"] },
  });

  const lastVersion = await DietPlan.findOne({ member: memberId }).sort({ version: -1 }).select("version");
  const nextVersion = (lastVersion?.version || 0) + 1;

  const draft = await DietPlan.create({
    member: memberId,
    dietitian: req.user._id,
    requestId: openReq._id,
    status: "draft",
    source: "ml",
    isActive: false,
    version: nextVersion,
    dietPreference: mlResult.dietPreference,
    targets: mlResult.targets,
    days: mlResult.days,
    foodIds: mlResult.foodIds || [],
    healthRecordVersion,
    inputSnapshot: snapshot,
    allergensApplied: mlResult.allergensApplied || [],
    conditionNotes: mlResult.conditionNotes || [],
    varietyNote: mlResult.varietyNote || null,
    similarityToPrevious: mlResult.similarityToPrevious || 0,
  });

  res.status(201).json({ plan: draft });
});

// PUT /api/diet-plans/:id — dietitian edits current draft (blocks allergens & diet violations)
exports.updatePlan = asyncHandler(async (req, res) => {
  if (req.user.role === "owner") {
    throw httpError(403, "Owner has read-only access to plans.");
  }
  if (req.user.role !== "dietitian") {
    throw httpError(403, "Only the assigned dietitian can edit diet plans.");
  }
  const plan = await DietPlan.findById(req.params.id);
  if (!plan) throw httpError(404, "Plan not found");
  await ensureDietitianOwnsMember(req.user._id, plan.member);

  if (plan.status === "approved" || plan.status === "archived") {
    throw httpError(403, "Locked. The member must send a new request to change this plan.");
  }
  const openReq = await getOpenRequestForMember(plan.member, req.user._id);
  if (!openReq) {
    throw httpError(403, "No diet request from this member. The member must send a request first.");
  }

  const { days, meals, notes } = req.body;
  const { snapshot } = await buildMemberSnapshot(plan.member);

  if (days !== undefined) {
    const err = validateMealsAgainstSafety(days, snapshot);
    if (err) throw httpError(400, err);
    plan.days = recomputePlanTotals(days);
    const foods = new Set();
    for (const d of plan.days) {
      for (const m of d.meals || []) {
        for (const it of m.items || []) foods.add(String(it.food || "").toLowerCase());
      }
    }
    plan.foodIds = Array.from(foods);
  }
  if (meals !== undefined) plan.meals = meals;
  if (notes !== undefined) plan.notes = notes;
  await plan.save();
  res.json({ plan });
});

// PUT /api/diet-plans/:id/approve (and /finalize) — dietitian approves current draft
exports.approvePlan = asyncHandler(async (req, res) => {
  if (req.user.role === "owner") {
    throw httpError(403, "Owner has read-only access to plans.");
  }
  if (req.user.role !== "dietitian") {
    throw httpError(403, "Only the assigned dietitian can approve diet plans.");
  }
  const plan = await DietPlan.findById(req.params.id);
  if (!plan) throw httpError(404, "Plan not found");
  await ensureDietitianOwnsMember(req.user._id, plan.member);

  if (plan.status === "approved" || plan.status === "archived") {
    throw httpError(403, "Locked. The member must send a new request to change this plan.");
  }
  const openReq = await getOpenRequestForMember(plan.member, req.user._id);
  if (!openReq) {
    throw httpError(403, "No diet request from this member. The member must send a request first.");
  }

  // Re-validate safety & Indian meat policy before approving
  const { snapshot } = await buildMemberSnapshot(plan.member);
  const safetyErr = validateMealsAgainstSafety(plan.days, snapshot);
  if (safetyErr) throw httpError(400, safetyErr);

  // Archive previous approved plans
  const prevApproved = await DietPlan.findOne({ member: plan.member, status: "approved", isActive: true });
  await DietPlan.updateMany(
    { member: plan.member, status: "approved", _id: { $ne: plan._id } },
    { $set: { status: "archived", isActive: false } }
  );

  // Approve this plan
  plan.status = "approved";
  plan.isActive = true;
  plan.finalizedAt = new Date();
  plan.previousPlanRef = prevApproved?._id || null;
  await plan.save();

  // Delete any other unapproved drafts for this member
  await DietPlan.deleteMany({
    member: plan.member,
    _id: { $ne: plan._id },
    status: { $in: ["draft", "pending", "under_review"] },
  });

  // Complete the open diet request
  openReq.status = "Completed";
  openReq.completedAt = new Date();
  openReq.resultingDietPlanId = plan._id;
  await openReq.save();

  res.json({ plan, completedRequest: openReq });
});

exports.finalizePlan = exports.approvePlan;

// Legacy endpoints preserved
exports.getPlansForMember = asyncHandler(async (req, res) => {
  if (req.user.role === "dietitian") {
    await ensureDietitianOwnsMember(req.user._id, req.params.memberId);
  }
  const plans = await DietPlan.find({ member: req.params.memberId, status: { $in: ["approved", "archived"] } })
    .populate("dietitian", "name surname")
    .sort({ createdAt: -1 });
  res.json({ count: plans.length, plans });
});

exports.getAllPlans = asyncHandler(async (req, res) => {
  const filter = req.user.role === "dietitian"
    ? { dietitian: req.user._id, status: { $in: ["draft", "pending", "under_review", "approved", "archived"] } }
    : {};
  const plans = await DietPlan.find(filter)
    .populate("member", "name surname userId")
    .populate("dietitian", "name surname userId")
    .sort({ finalizedAt: -1, createdAt: -1 });

  // P3/Q2: Owner sees draft existence/status only (no unapproved draft content)
  const sanitized = plans.map((p) => {
    const obj = p.toJSON();
    if (req.user.role === "owner" && ["draft", "pending", "under_review"].includes(obj.status)) {
      return {
        _id: obj._id,
        member: obj.member,
        dietitian: obj.dietitian,
        version: obj.version,
        status: "Draft in progress",
        source: obj.source,
        healthRecordVersion: obj.healthRecordVersion,
        createdAt: obj.createdAt,
        isDraftPlaceholder: true,
      };
    }
    return obj;
  });
  res.json({ count: sanitized.length, plans: sanitized });
});

exports.getAllSupplements = asyncHandler(async (req, res) => {
  const filter = req.user.role === "dietitian"
    ? { dietitianId: req.user._id, status: { $in: ["Approved", "Archived"] } }
    : { status: { $in: ["Approved", "Archived"] } };
  const supplements = await SupplementSuggestion.find(filter)
    .populate("member", "name surname userId")
    .populate("dietitianId", "name surname userId")
    .sort({ approvedAt: -1, createdAt: -1 });
  res.json({ count: supplements.length, supplements });
});

exports.createPlan = asyncHandler(async (req, res) => {
  if (req.user.role === "owner") {
    throw httpError(403, "Owner has read-only access to plans.");
  }
  if (req.user.role !== "dietitian") {
    throw httpError(403, "Only the assigned dietitian can create diet plans.");
  }
  const { memberId, days, meals, notes } = req.body;
  if (!memberId) throw httpError(400, "memberId is required");
  await ensureDietitianOwnsMember(req.user._id, memberId);
  const openReq = await getOpenRequestForMember(memberId, req.user._id);
  if (!openReq) {
    throw httpError(403, "No diet request from this member. The member must send a request first.");
  }
  const { snapshot, healthRecordVersion } = await buildMemberSnapshot(memberId);
  if (days) {
    const err = validateMealsAgainstSafety(days, snapshot);
    if (err) throw httpError(400, err);
  }
  const plan = await DietPlan.create({
    member: memberId,
    dietitian: req.user._id,
    requestId: openReq._id,
    days: days ? recomputePlanTotals(days) : [],
    meals: meals || [],
    notes,
    status: "draft",
    source: "manual",
    isActive: false,
    healthRecordVersion,
    inputSnapshot: snapshot,
  });
  res.status(201).json({ plan });
});
