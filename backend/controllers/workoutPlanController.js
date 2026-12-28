const WorkoutPlan = require("../models/WorkoutPlan");
const User = require("../models/User");
const HealthRecord = require("../models/HealthRecord");
const Progress = require("../models/Progress");
const PlanFeedback = require("../models/PlanFeedback");
const PlanRequest = require("../models/PlanRequest");
const PlanFingerprint = require("../models/PlanFingerprint");
const { asyncHandler, httpError } = require("../helper/utils");
const { callMLService } = require("../helper/mlClient");
const { DEFAULT_GYM_EQUIPMENT } = require("../config/equipment");

// ── Member Plan Requests (§F2) ────────────────────────────────────────────────

// POST /api/workout-plans/requests — member requests a new workout plan
exports.createPlanRequest = asyncHandler(async (req, res) => {
  const member = await User.findById(req.user._id);
  if (!member || member.role !== "member") {
    throw httpError(403, "Only members can submit plan requests");
  }
  if (!member.assignedTrainer) {
    throw httpError(400, "You must select and have an assigned trainer before requesting a workout plan.");
  }

  // Only ONE open request per member at a time (§F2)
  const existingOpen = await PlanRequest.findOne({
    member: member._id,
    status: { $in: ["Open", "open"] },
  });
  if (existingOpen) {
    throw httpError(409, "You already have an open plan request.");
  }

  const { kind, note } = req.body;
  const newRequest = await PlanRequest.create({
    member: member._id,
    trainer: member.assignedTrainer,
    kind: kind || "New plan",
    note: (note || "").trim(),
    status: "Open",
    requestedAt: new Date(),
  });

  res.status(201).json({
    message: "Workout plan request submitted successfully to your trainer.",
    request: newRequest,
  });
});

// GET /api/workout-plans/requests/my — member views own plan requests
exports.getMyPlanRequests = asyncHandler(async (req, res) => {
  const requests = await PlanRequest.find({ member: req.user._id })
    .populate("trainer", "name surname")
    .sort({ requestedAt: -1 });

  res.json({ count: requests.length, requests });
});

// GET /api/workout-plans/requests/member/:memberId — trainer or owner views member's plan requests
exports.getMemberPlanRequests = asyncHandler(async (req, res) => {
  const memberId = req.params.memberId || req.params.id;
  const member = await User.findById(memberId);
  if (!member) throw httpError(404, "Member not found");

  if (req.user.role === "trainer" && (!member.assignedTrainer || !member.assignedTrainer.equals(req.user._id))) {
    throw httpError(403, "Access denied. You can only view requests for your assigned members.");
  }

  const requests = await PlanRequest.find({ member: member._id })
    .populate("trainer", "name surname")
    .sort({ requestedAt: -1 });

  res.json({ count: requests.length, requests });
});

// ── Trainer / Staff Plan Management ──────────────────────────────────────────

// POST /api/workout-plans/generate/:memberId — Trainer clicks "Generate New Plan" (§F2, §F3)
exports.generatePlan = asyncHandler(async (req, res) => {
  const memberId = req.params.memberId || req.params.id;
  const member = await User.findById(memberId);
  if (!member || member.role !== "member") {
    throw httpError(404, "Member not found");
  }

  // §F2, P3: Owner has read-only access to plans
  if (req.user.role === "owner") {
    throw httpError(403, "Owner has read-only access to plans.");
  }
  if (req.user.role !== "trainer" || !member.assignedTrainer || !member.assignedTrainer.equals(req.user._id)) {
    throw httpError(403, "Access denied. You can only generate plans for your assigned members.");
  }

  // §F2: Must have an Open PlanRequest owned by the calling trainer
  const openRequest = await PlanRequest.findOne({
    member: member._id,
    trainer: req.user._id,
    status: { $in: ["Open", "open"] },
  });
  if (!openRequest) {
    throw httpError(403, "No plan request from this member. The member must send a request first.");
  }

  // §F3: Delete any previous unapproved draft and store its fingerprint (last 5 kept)
  const existingDraft = await WorkoutPlan.findOne({
    member: member._id,
    status: { $in: ["Draft", "draft"] },
  });
  if (existingDraft) {
    const draftExIds = [];
    for (const day of existingDraft.weeklyPlan || []) {
      for (const ex of day.exercises || []) {
        const eid = ex.exerciseId || ex.name;
        if (eid) draftExIds.push(String(eid));
      }
    }
    if (draftExIds.length > 0) {
      await PlanFingerprint.create({
        memberId: member._id,
        exerciseIds: Array.from(new Set(draftExIds)),
        createdAt: new Date(),
      });
    }
    await WorkoutPlan.findByIdAndDelete(existingDraft._id);
  }

  // Prune fingerprints to keep at most last 5 per member
  const allFingerprints = await PlanFingerprint.find({ memberId: member._id }).sort({ createdAt: -1 });
  if (allFingerprints.length > 5) {
    const toDelete = allFingerprints.slice(5).map(f => f._id);
    await PlanFingerprint.deleteMany({ _id: { $in: toDelete } });
  }

  // 1. Fetch current health record & full history
  const currentHealth = await HealthRecord.findOne({ memberId: member._id, isCurrent: true });
  const healthHistory = await HealthRecord.find({ memberId: member._id }).sort({ version: 1 });

  // Compute weight trend slope (kg/month) across health records
  let weightTrendSlope = 0.0;
  if (healthHistory.length >= 2) {
    const firstRec = healthHistory[0];
    const lastRec = healthHistory[healthHistory.length - 1];
    const months = Math.max(1, (new Date(lastRec.createdAt) - new Date(firstRec.createdAt)) / (30 * 24 * 3600 * 1000));
    weightTrendSlope = (lastRec.weightKg - firstRec.weightKg) / months;
  }

  // Earlier plan completion rate from Progress records
  const totalProgressCount = await Progress.countDocuments({ member: member._id });
  const completedProgressCount = await Progress.countDocuments({ member: member._id, done: true });
  const completionRate = totalProgressCount > 0 ? (completedProgressCount / totalProgressCount) : 0.85;

  // Calculate age & BMI
  let age = 28;
  if (member.dob) {
    const diff = Date.now() - new Date(member.dob).getTime();
    age = Math.floor(diff / (365.25 * 24 * 60 * 60 * 1000));
  }
  const height = currentHealth ? currentHealth.heightCm : (member.height || 175);
  const weight = currentHealth ? currentHealth.weightKg : (member.weight || 70);
  const bmi = height > 0 ? Number((weight / ((height / 100) ** 2)).toFixed(1)) : 22.8;

  // Build full inputSnapshot per §B4
  const memberSnapshot = {
    age,
    gender: member.gender || "male",
    height,
    weight,
    bmi,
    bodyFat: currentHealth?.bodyFatPct ?? member.bodyFat,
    fitnessGoal: currentHealth?.goal ?? member.fitnessGoal ?? "general_fitness",
    fitnessLevel: currentHealth?.fitnessLevel ?? member.fitnessLevel ?? "beginner",
    workoutExperience: currentHealth?.experienceLevel ?? member.workoutExperience ?? "none",
    daysPerWeek: currentHealth?.daysPerWeek ?? 6,
    healthRecordVersion: currentHealth?.version ?? 1,
    weightTrendSlope: Number(weightTrendSlope.toFixed(2)),
    healthChangeCount: healthHistory.length,
    completionRate: Number(completionRate.toFixed(2)),
    injuries: currentHealth?.injuries ?? member.injuries ?? [],
    conditions: currentHealth?.conditions ?? member.medicalConditions ?? [],
    allergies: currentHealth?.allergies ?? member.allergies ?? [],
  };

  // 2. §F3: Non-repetition compares against approved/archived plans plus last 5 fingerprints
  const approvedPlans = await WorkoutPlan.find({
    member: member._id,
    status: { $in: ["Approved", "approved", "Archived", "archived"] },
  });
  const keptFingerprints = await PlanFingerprint.find({ memberId: member._id })
    .sort({ createdAt: -1 })
    .limit(5);

  const previousPlans = [
    ...approvedPlans.map(p => ({
      version: p.version,
      weeklyPlan: p.weeklyPlan,
    })),
    ...keptFingerprints.map(f => ({
      version: 0,
      weeklyPlan: [
        {
          day: "All",
          exercises: f.exerciseIds.map(id => ({ exerciseId: id, name: id })),
        },
      ],
    })),
  ];

  // 3. Call Python ML Microservice
  const mlPayload = {
    memberSnapshot,
    previousPlans,
    gymEquipment: DEFAULT_GYM_EQUIPMENT,
    seed: Math.floor(Math.random() * 1000000),
  };

  const mlResponse = await callMLService("/generate-workout", mlPayload);
  if (!mlResponse || !mlResponse.weeklyPlan) {
    throw httpError(503, "Recommendation service is not running. Please start the ML microservice on port 8000.");
  }

  // 3b. Hard server-side injury day replacement & varied sets/reps/rest
  const { replaceInjuredDays } = require("../helper/workoutSafety");
  const safeRes = replaceInjuredDays(mlResponse.weeklyPlan, memberSnapshot.injuries, {
    goal: memberSnapshot.fitnessGoal,
    fitnessLevel: memberSnapshot.fitnessLevel,
    age: memberSnapshot.age,
  });

  // 4. Compute next version number based on approved history
  const maxVersion = approvedPlans.length > 0 ? Math.max(...approvedPlans.map(p => p.version || 1)) : 0;
  const nextVersion = maxVersion + 1;

  // 5. Create NEW single WorkoutPlan document (status = "Draft", isActive = false)
  const notesParts = [mlResponse.varietyNote, safeRes.injuryNote].filter(Boolean);
  const newPlan = await WorkoutPlan.create({
    member: member._id,
    trainer: req.user._id,
    version: nextVersion,
    generationId: mlResponse.generationId,
    generatedAt: new Date(mlResponse.generatedAt || Date.now()),
    status: "Draft",
    source: "ml",
    modelVersion: mlResponse.modelVersion || "2.1.0",
    inputSnapshot: memberSnapshot,
    healthRecordVersion: memberSnapshot.healthRecordVersion,
    fingerprint: mlResponse.fingerprint || [],
    similarityToPrevious: mlResponse.similarityToPrevious || 0.0,
    varietyNote: mlResponse.varietyNote || null,
    isActive: false,
    splitType: mlResponse.splitType || "Push / Pull / Legs",
    weeklyPlan: safeRes.days,
    notes: notesParts.join(" | "),
  });

  const populated = await WorkoutPlan.findById(newPlan._id)
    .populate("trainer", "name surname specialization")
    .populate("member", "name surname userId");

  res.status(201).json({ plan: populated });
});

// GET /api/workout-plans/member/:memberId — Trainer/Owner views member's draft, active plan, history and request status (§F3)
exports.getPlansForMember = asyncHandler(async (req, res) => {
  const memberId = req.params.memberId || req.params.id;
  const member = await User.findById(memberId);
  if (!member) throw httpError(404, "Member not found");

  if (req.user.role === "trainer" && (!member.assignedTrainer || !member.assignedTrainer.equals(req.user._id))) {
    throw httpError(403, "Access denied. You can only view plans for your assigned members.");
  }

  // Open plan request
  const openRequest = await PlanRequest.findOne({
    member: member._id,
    status: { $in: ["Open", "open"] },
  }).sort({ requestedAt: -1 });

  // Single current draft (if any)
  const draft = await WorkoutPlan.findOne({
    member: member._id,
    status: { $in: ["Draft", "draft"] },
  })
    .populate("trainer", "name surname")
    .sort({ createdAt: -1 });

  // Active approved plan
  const activePlan = await WorkoutPlan.findOne({
    member: member._id,
    isActive: true,
    status: { $in: ["Approved", "approved"] },
  }).populate("trainer", "name surname");

  // Approved and archived history
  const history = await WorkoutPlan.find({
    member: member._id,
    status: { $in: ["Approved", "approved", "Archived", "archived"] },
  })
    .populate("trainer", "name surname")
    .sort({ approvedAt: -1, createdAt: -1 });

  const combinedPlans = [
    ...(draft ? [draft] : []),
    ...history,
  ];

  res.json({
    draft,
    activePlan,
    history,
    openRequest,
    count: combinedPlans.length,
    plans: combinedPlans,
  });
});

// PUT /api/workout-plans/:id — Trainer edits a draft plan (§F2)
exports.updatePlan = asyncHandler(async (req, res) => {
  if (req.user.role === "owner") {
    throw httpError(403, "Owner has read-only access to plans.");
  }
  const plan = await WorkoutPlan.findById(req.params.id);
  if (!plan) throw httpError(404, "Plan not found");

  if (plan.status === "Approved") {
    throw httpError(400, "Approved plans cannot be modified directly. The member must send a new request.");
  }

  // §F2: Only assigned trainer can edit
  if (req.user.role !== "trainer" || !plan.trainer || !plan.trainer.equals(req.user._id)) {
    throw httpError(403, "Access denied. Only the assigned trainer can edit this plan draft.");
  }

  // §F2: Member must have an Open request
  const openRequest = await PlanRequest.findOne({
    member: plan.member,
    trainer: req.user._id,
    status: { $in: ["Open", "open"] },
  });
  if (!openRequest) {
    throw httpError(403, "No open plan request from this member. The member must send a request first.");
  }

  const { weeklyPlan, notes, splitType } = req.body;
  if (weeklyPlan !== undefined) plan.weeklyPlan = weeklyPlan;
  if (notes !== undefined) plan.notes = notes;
  if (splitType !== undefined) plan.splitType = splitType;

  await plan.save();
  res.json({ plan });
});

// POST /api/workout-plans/:id/approve — Trainer approves draft plan (§F2, §F3)
exports.approvePlan = asyncHandler(async (req, res) => {
  if (req.user.role === "owner") {
    throw httpError(403, "Owner has read-only access to plans.");
  }
  const plan = await WorkoutPlan.findById(req.params.id);
  if (!plan) throw httpError(404, "Plan not found");

  // §F2: Only assigned trainer can approve
  if (req.user.role !== "trainer" || !plan.trainer || !plan.trainer.equals(req.user._id)) {
    throw httpError(403, "Access denied. Only the assigned trainer can approve this plan.");
  }

  // §F2: Member must have an Open request
  const openRequest = await PlanRequest.findOne({
    member: plan.member,
    trainer: req.user._id,
    status: { $in: ["Open", "open"] },
  });
  if (!openRequest) {
    throw httpError(403, "No open plan request from this member. The member must send a request first.");
  }

  // 1. Archive any previous active plan for this member atomically
  const prevActive = await WorkoutPlan.findOne({
    member: plan.member,
    isActive: true,
    _id: { $ne: plan._id },
  });
  if (prevActive) {
    plan.previousPlanRef = prevActive._id;
  }
  await WorkoutPlan.updateMany(
    {
      member: plan.member,
      _id: { $ne: plan._id },
      isActive: true,
    },
    {
      $set: {
        status: "Archived",
        isActive: false,
        archivedAt: new Date(),
      },
    }
  );

  // 2. Set this plan as Approved & Active
  plan.status = "Approved";
  plan.isActive = true;
  plan.approvedAt = new Date();
  plan.approvedBy = req.user._id;
  plan.finalizedAt = new Date();
  await plan.save();

  // 3. Complete the open PlanRequest (§F2)
  openRequest.status = "Completed";
  openRequest.completedAt = new Date();
  openRequest.planId = plan._id;
  await openRequest.save();

  // 4. §F3: Delete any remaining unapproved drafts for this member
  await WorkoutPlan.deleteMany({
    member: plan.member,
    _id: { $ne: plan._id },
    status: { $in: ["Draft", "draft", "Discarded", "discarded"] },
  });

  // 5. Record PlanFeedback if draft was modified
  if (req.body && req.body.diffSummary) {
    await PlanFeedback.create({
      planId: plan._id,
      memberId: plan.member,
      trainerId: req.user._id,
      draftContent: req.body.draftContent || plan.weeklyPlan,
      finalContent: plan.weeklyPlan,
      diffSummary: req.body.diffSummary,
      trainerNotes: req.body.trainerNotes || plan.notes,
    });
  }

  const populated = await WorkoutPlan.findById(plan._id)
    .populate("trainer", "name surname specialization")
    .populate("member", "name surname userId");

  res.json({ message: "Workout plan approved and activated successfully", plan: populated });
});

// ── Member Plan Endpoints ────────────────────────────────────────────────────

// GET /api/workout-plans/my/active (or /my/approved) — Member views single active approved plan
exports.getMyApprovedPlan = asyncHandler(async (req, res) => {
  const plan = await WorkoutPlan.findOne({
    member: req.user._id,
    isActive: true,
    status: { $in: ["Approved", "approved"] },
  }).populate("trainer", "name surname specialization");

  res.json({ plan: plan || null });
});

// GET /api/workout-plans/my/history — Member views past approved/archived plans
exports.getMyPlanHistory = asyncHandler(async (req, res) => {
  const plans = await WorkoutPlan.find({
    member: req.user._id,
    status: { $in: ["Approved", "approved", "Archived", "archived"] },
  })
    .populate("trainer", "name surname specialization")
    .sort({ isActive: -1, approvedAt: -1, createdAt: -1 });

  res.json({ count: plans.length, plans });
});

// GET /api/workout-plans/my/today — Reminder-style view for today's workout
exports.getTodayWorkout = asyncHandler(async (req, res) => {
  const plan = await WorkoutPlan.findOne({
    member: req.user._id,
    isActive: true,
    status: { $in: ["Approved", "approved"] },
  }).populate("trainer", "name surname");

  const weekdays = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const localDay = req.query.day || weekdays[new Date().getDay()];

  // Today's date string "YYYY-MM-DD"
  const now = new Date();
  const dateString = req.query.date || now.toISOString().split("T")[0];

  const progressRecord = await Progress.findOne({
    member: req.user._id,
    dateString,
  });

  if (!plan) {
    return res.json({
      plan: null,
      day: localDay,
      dateString,
      isRestDay: true,
      isDone: Boolean(progressRecord?.done),
      focus: "No active approved workout plan",
      exercises: [],
    });
  }

  // Find exercises for today's weekday
  const dayPlan = (plan.weeklyPlan || []).find(d => d.day.toLowerCase() === localDay.toLowerCase());
  const exercises = dayPlan ? dayPlan.exercises : [];
  const isRestDay = localDay === "Sunday" || exercises.length === 0;

  res.json({
    planId: plan._id,
    trainerName: plan.trainer ? `${plan.trainer.name} ${plan.trainer.surname || ""}`.trim() : "Trainer",
    day: localDay,
    dateString,
    focus: dayPlan?.focus || (isRestDay ? "Rest & Recovery" : "Workout"),
    isRestDay,
    isDone: Boolean(progressRecord?.done),
    exercises,
  });
});

// POST /api/workout-plans/my/progress — Member marks today's workout done
exports.markProgress = asyncHandler(async (req, res) => {
  const { planId, dateString, note, weightKg } = req.body;
  const todayStr = dateString || new Date().toISOString().split("T")[0];

  const progress = await Progress.findOneAndUpdate(
    { member: req.user._id, dateString: todayStr },
    {
      $set: {
        member: req.user._id,
        planId: planId || null,
        date: new Date(),
        dateString: todayStr,
        done: true,
        followedWorkoutPlan: true,
        note: note || "",
        ...(weightKg ? { weightKg: Number(weightKg) } : {}),
      },
    },
    { new: true, upsert: true }
  );

  res.json({ message: "Workout marked as completed successfully", progress });
});

// GET /api/workout-plans — Owner views all plans
exports.getAllPlans = asyncHandler(async (req, res) => {
  const filter = req.user.role === "trainer"
    ? { trainer: req.user._id, status: { $in: ["Approved", "approved", "Archived", "archived"] } }
    : {};
  const plans = await WorkoutPlan.find(filter)
    .populate("member", "name surname userId")
    .populate("trainer", "name surname userId")
    .sort({ approvedAt: -1, createdAt: -1 });

  // P3/Q2: Owner sees draft existence/status only (no unapproved draft content)
  const sanitized = plans.map((p) => {
    const obj = p.toJSON();
    if (req.user.role === "owner" && ["Draft", "draft", "pending", "under_review"].includes(obj.status)) {
      return {
        _id: obj._id,
        member: obj.member,
        trainer: obj.trainer,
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

// Fallback legacy methods for existing tests
exports.getMyPlan = exports.getMyApprovedPlan;
exports.createPlan = asyncHandler(async (req, res) => {
  if (req.user.role === "owner") {
    throw httpError(403, "Owner has read-only access to plans.");
  }
  const { memberId, weeklyPlan, notes } = req.body;
  if (!memberId) throw httpError(400, "memberId is required");
  const plan = await WorkoutPlan.create({
    member: memberId,
    trainer: req.user._id,
    weeklyPlan: weeklyPlan || [],
    notes,
    status: "Draft",
    source: "manual",
    isActive: false,
  });
  res.status(201).json({ plan });
});
