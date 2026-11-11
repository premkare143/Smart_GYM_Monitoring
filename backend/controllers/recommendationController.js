const User = require("../models/User");
const WorkoutSuggestion = require("../models/WorkoutSuggestion");
const WorkoutPlan = require("../models/WorkoutPlan");
const WorkoutPlanChangeRequest = require("../models/WorkoutPlanChangeRequest");
const { asyncHandler, httpError } = require("../helper/utils");
const { callMLService } = require("../helper/mlClient");

let cachedCatalog = null;
const getCatalog = async () => {
  if (cachedCatalog) return cachedCatalog;
  try {
    const data = await callMLService("/api/v1/recommend/catalog");
    if (data && data.availableExercises && data.availableExercises.length > 0) {
      cachedCatalog = data;
      return cachedCatalog;
    }
  } catch (_) {}
  return {
    availableExercises: [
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
      "Zone 2 Low-Intensity Walk"
    ],
    coachingCues: {
      "Flat Dumbbell Bench Press": "Keep elbows tucked at 45 degrees, full controlled stretch at bottom.",
      "Incline Dumbbell Press": "Press in an arch over upper chest, maintain neutral wrists.",
      "Cable Chest Fly": "Squeeze chest at peak contraction, keep slight bend in elbows.",
      "Tricep Rope Pushdown": "Lock out elbows cleanly at bottom, keep shoulders pinned.",
      "Lat Pulldown": "Drive down with elbows, depress and retract scapula.",
      "Chest-Supported Dumbbell Row": "Pull dumbbells towards hips, keep chest flat on pad.",
      "Seated Cable Row": "Maintain upright neutral spine, squeeze shoulder blades together.",
      "Dumbbell Bicep Curl": "Supinate wrists at top, controlled 2-second eccentric descent.",
      "Leg Press": "Place feet shoulder-width, drive through midfoot without locking knees.",
      "Lying Leg Curl": "Keep hips pressed against bench, squeeze hamstrings at peak curl.",
      "Standing Calf Raise": "Full stretch at bottom, hold 1-second pause at top contraction.",
      "Plank Hold": "Engage core and glutes, maintain straight line from head to heels.",
      "Dumbbell Lateral Raise": "Lead movement with elbows, stop at shoulder height.",
      "Cable Face Pulls": "Pull rope towards bridge of nose, externally rotate rotator cuffs.",
      "Neutral-Grip Dumbbell Press": "Neutral palms reduce shoulder impingement; press vertically.",
      "Goblet Squat": "Keep elbows inside knees, maintain tall proud chest.",
      "Push Ups": "Keep core tight, lower chest until elbows reach 90 degrees.",
      "Zone 2 Low-Intensity Walk": "Maintain conversational breathing pace for aerobic base recovery."
    }
  };
};

// GET /api/recommendations/workout/:memberId?force=true
// Staff (trainer) or Owner triggers/fetches AI suggestion exclusively from Python ML Microservice
exports.getWorkoutSuggestion = asyncHandler(async (req, res) => {
  const member = await User.findById(req.params.memberId).populate("assignedTimeSlot");
  if (!member || member.role !== "member") {
    throw httpError(404, "Member not found");
  }

  // Calculate age and BMI
  let age = null;
  if (member.dob) {
    const diff = Date.now() - new Date(member.dob).getTime();
    age = Math.floor(diff / (365.25 * 24 * 60 * 60 * 1000));
  }
  let bmi = null;
  if (member.height && member.weight) {
    const hM = member.height / 100;
    bmi = Number((member.weight / (hM * hM)).toFixed(1));
  }

  // force=true: supersede any existing suggestion and generate a fresh one from ML
  const forceNew = req.query.force === "true";

  // Check if an existing suggestion exists
  let suggestion = await WorkoutSuggestion.findOne({
    member: member._id,
  }).sort({ createdAt: -1 });

  const currentHealth = {
    fitnessGoal: member.fitnessGoal || "",
    workoutExperience: member.workoutExperience || "",
    medicalConditions: member.medicalConditions || "",
    injuries: member.injuries || "",
    height: member.height || 0,
    weight: member.weight || 0,
    fitnessLevel: member.fitnessLevel || "",
    bodyFat: member.bodyFat || 0,
  };

  // Check if member's health info was updated since the last suggestion was created
  let healthInfoChanged = false;
  if (suggestion) {
    if (suggestion.memberHealthSnapshot && suggestion.memberHealthSnapshot.fitnessGoal) {
      const snap = suggestion.memberHealthSnapshot;
      healthInfoChanged =
        currentHealth.fitnessGoal !== (snap.fitnessGoal || "") ||
        currentHealth.workoutExperience !== (snap.workoutExperience || "") ||
        currentHealth.medicalConditions !== (snap.medicalConditions || "") ||
        currentHealth.injuries !== (snap.injuries || "") ||
        currentHealth.height !== (snap.height || 0) ||
        currentHealth.weight !== (snap.weight || 0) ||
        currentHealth.fitnessLevel !== (snap.fitnessLevel || "") ||
        currentHealth.bodyFat !== (snap.bodyFat || 0);
    } else if (member.updatedAt && suggestion.createdAt) {
      healthInfoChanged =
        new Date(member.updatedAt).getTime() >
        new Date(suggestion.createdAt).getTime() + 1000;
    }
  }

  // Check if there is a pending workout plan change request from the member
  const pendingChangeRequest = await WorkoutPlanChangeRequest.findOne({
    member: member._id,
    status: "pending",
  }).sort({ createdAt: -1 });

  let aiData = null;

  // Collect previous exercise names so ML service can provide progression/variation
  let previousExercises = [];
  if (suggestion && suggestion.reviewedSchedule) {
    suggestion.reviewedSchedule.forEach((day) => {
      (day.exercises || []).forEach((ex) => {
        if (ex.name) previousExercises.push(ex.name);
      });
    });
  }

  // Regenerate if: no suggestion, rejected, superseded, trainer explicitly forced, health info updated, or pending plan change request
  const needsNew =
    !suggestion ||
    suggestion.status === "rejected" ||
    suggestion.status === "superseded" ||
    forceNew ||
    healthInfoChanged ||
    Boolean(pendingChangeRequest && suggestion.status === "approved");

  if (needsNew) {
    let oldSuggestionId = null;
    // Mark previous suggestion as superseded (preserves history copy)
    if (suggestion && suggestion.status !== "rejected" && suggestion.status !== "superseded") {
      oldSuggestionId = suggestion._id;
      await WorkoutSuggestion.findByIdAndUpdate(suggestion._id, { status: "superseded" });
    }

    // Pure Machine Learning inference via FastAPI ML Microservice (:8000)
    aiData = await callMLService("/api/v1/recommend/workout", {
      memberId: String(member._id),
      fitnessGoal: member.fitnessGoal,
      workoutExperience: member.workoutExperience,
      medicalConditions: member.medicalConditions,
      injuries: member.injuries,
      age,
      bmi,
      gender: member.gender,
      height: member.height,
      weight: member.weight,
      bodyFat: member.bodyFat,
      dietPreference: member.dietPreference,
      previousExercises,
    });

    if (!aiData) {
      throw httpError(503, "Python ML Microservice (Port 8000) is offline. Please start the ML service.");
    }

    const trainerId = member.assignedTrainer || req.user._id;

    suggestion = await WorkoutSuggestion.create({
      member: member._id,
      trainer: trainerId,
      status: "pending_review",
      aiSplitType: aiData.splitType || "Trained ML Split",
      contraindicationsApplied: aiData.contraindicationsApplied || [],
      suggestedSchedule: aiData.schedule,
      reviewedSchedule: aiData.schedule,
      memberHealthSnapshot: currentHealth,
      previousSuggestionRef: oldSuggestionId,
      planChangeRequestId: pendingChangeRequest ? pendingChangeRequest._id : null,
    });
  }

  const catalog = (aiData && aiData.availableExercises && aiData.availableExercises.length > 0)
    ? aiData
    : await getCatalog();
  if (aiData && aiData.availableExercises) cachedCatalog = aiData;

  res.json({
    available: true,
    suggestion,
    healthInfoChanged,
    hasPendingChangeRequest: Boolean(pendingChangeRequest),
    pendingChangeRequest,
    availableExercises: catalog.availableExercises || [],
    coachingCues: catalog.coachingCues || {},
    exerciseVolumeMap: catalog.exerciseVolumeMap || {},
    member: {
      _id: member._id,
      userId: member.userId,
      name: `${member.name} ${member.surname || ""}`.trim(),
      mobile: member.mobile,
      gender: member.gender,
      age,
      bmi,
      height: member.height,
      weight: member.weight,
      bodyFat: member.bodyFat,
      fitnessLevel: member.fitnessLevel,
      fitnessGoal: member.fitnessGoal,
      fitnessGoalOther: member.fitnessGoalOther,
      workoutExperience: member.workoutExperience,
      dietPreference: member.dietPreference,
      medicalConditions: member.medicalConditions,
      injuries: member.injuries,
      assignedTimeSlot: member.assignedTimeSlot,
    },
  });
});

// PUT /api/recommendations/workout/:id/review
// Trainer reviews, edits, and approves/rejects the AI suggestion
exports.reviewWorkoutSuggestion = asyncHandler(async (req, res) => {
  const { status, reviewedSchedule, trainerNotes } = req.body;
  if (!["approved", "rejected"].includes(status)) {
    throw httpError(400, "status must be 'approved' or 'rejected'");
  }

  const suggestion = await WorkoutSuggestion.findById(req.params.id);
  if (!suggestion) throw httpError(404, "Workout suggestion not found");

  suggestion.status = status;
  if (reviewedSchedule) suggestion.reviewedSchedule = reviewedSchedule;
  if (trainerNotes !== undefined) suggestion.trainerNotes = trainerNotes;
  suggestion.reviewedAt = new Date();
  suggestion.trainer = req.user._id;

  await suggestion.save();

  // If approved, sync to official WorkoutPlan with source = "ml"
  // The old plan is kept in DB with isActive=false as history (previousPlanRef stored in new plan)
  if (status === "approved") {
    const weeklyPlan = (suggestion.reviewedSchedule || []).map((dayItem) => ({
      day: dayItem.day,
      exercises: (dayItem.exercises || []).map((ex) => ({
        name: ex.name,
        equipment: ex.equipment || "No equipment",
        sets: Number(ex.sets) || 3,
        reps: Number(ex.reps) || 10,
        restSeconds: Number(ex.restSeconds) || 60,
        notes: ex.notes || "",
      })),
    }));

    // Deactivate the old plan — keep it in DB as history
    const oldPlan = await WorkoutPlan.findOneAndUpdate(
      { member: suggestion.member, isActive: true },
      { isActive: false },
      { new: false } // return the OLD document (before update)
    );

    const newPlan = await WorkoutPlan.create({
      member: suggestion.member,
      trainer: req.user._id,
      status: "approved",
      source: "ml",
      isActive: true,
      weeklyPlan,
      notes: trainerNotes || "Approved AI recommendation",
      finalizedAt: new Date(),
      // Link to old plan so history is preserved
      previousPlanRef: oldPlan ? oldPlan._id : null,
    });

    // If this approval fulfils a pending plan-change request, mark it fulfilled
    if (suggestion.planChangeRequestId) {
      await WorkoutPlanChangeRequest.findByIdAndUpdate(
        suggestion.planChangeRequestId,
        { status: "fulfilled", newPlanId: newPlan._id, fulfilledAt: new Date() }
      );
    } else {
      // Also check if there is any pending change request for this member
      await WorkoutPlanChangeRequest.findOneAndUpdate(
        { member: suggestion.member, status: "pending" },
        { status: "fulfilled", newPlanId: newPlan._id, fulfilledAt: new Date() }
      );
    }
  }

  res.json({
    message: `Workout suggestion ${status} successfully by Trainer.`,
    suggestion,
  });
});

// GET /api/recommendations/member/my-suggestions
// Member gets their trainer-approved active workout plan / suggestions
exports.getMemberApprovedSuggestion = asyncHandler(async (req, res) => {
  // 1. Check for active Approved WorkoutPlan first (source of truth)
  const activePlan = await WorkoutPlan.findOne({
    member: req.user._id,
    isActive: true,
    status: { $in: ["Approved", "approved"] },
  }).populate("trainer", "name surname specialization");

  if (activePlan) {
    return res.json({
      available: true,
      suggestion: {
        _id: activePlan._id,
        planId: activePlan._id,
        version: activePlan.version,
        trainer: activePlan.trainer,
        trainerNotes: activePlan.notes,
        splitType: activePlan.splitType,
        weeklyPlan: activePlan.weeklyPlan,
        reviewedSchedule: activePlan.weeklyPlan,
        contraindicationsApplied: activePlan.inputSnapshot?.contraindicationsApplied || [],
        reviewedAt: activePlan.approvedAt || activePlan.createdAt,
      },
    });
  }

  // 2. Fallback to legacy WorkoutSuggestion if any
  const suggestion = await WorkoutSuggestion.findOne({
    member: req.user._id,
    status: "approved",
  })
    .populate("trainer", "name surname specialization")
    .sort({ reviewedAt: -1 });

  if (!suggestion) {
    return res.json({
      available: false,
      message: "No approved workout plan available yet. Your trainer is reviewing your recommendations.",
    });
  }

  res.json({
    available: true,
    suggestion,
  });
});

// ── Workout Plan Change Requests (Member → Trainer) ─────────────────────────

// POST /api/recommendations/workout-change-requests
// Member submits a request to have their workout plan updated
exports.createWorkoutPlanChangeRequest = asyncHandler(async (req, res) => {
  const { reason } = req.body;
  if (!reason || !reason.trim()) throw httpError(400, "reason is required");

  const member = await User.findById(req.user._id);
  if (!member.assignedTrainer) throw httpError(400, "No trainer assigned yet.");

  // Block if there's already a pending request
  const existing = await WorkoutPlanChangeRequest.findOne({
    member: req.user._id,
    status: "pending",
  });
  if (existing) {
    throw httpError(409, "You already have a pending workout plan change request. Please wait for your trainer to respond.");
  }

  const request = await WorkoutPlanChangeRequest.create({
    member: req.user._id,
    trainer: member.assignedTrainer,
    reason: reason.trim(),
  });

  res.status(201).json({ message: "Workout plan change request submitted.", request });
});

// GET /api/recommendations/workout-change-requests/member
// Member views their own change requests
exports.getMemberWorkoutChangeRequests = asyncHandler(async (req, res) => {
  const requests = await WorkoutPlanChangeRequest.find({ member: req.user._id })
    .sort({ createdAt: -1 })
    .limit(10);
  res.json({ requests });
});

// GET /api/recommendations/workout-change-requests/trainer
// Trainer views pending requests from their members
exports.getTrainerWorkoutChangeRequests = asyncHandler(async (req, res) => {
  const requests = await WorkoutPlanChangeRequest.find({ trainer: req.user._id })
    .populate("member", "name surname userId fitnessGoal injuries height weight")
    .sort({ createdAt: -1 });
  res.json({ requests });
});

// PUT /api/recommendations/workout-change-requests/:id/dismiss
// Trainer dismisses a change request without generating a new plan
exports.dismissWorkoutChangeRequest = asyncHandler(async (req, res) => {
  const request = await WorkoutPlanChangeRequest.findById(req.params.id);
  if (!request) throw httpError(404, "Change request not found");
  if (String(request.trainer) !== String(req.user._id)) throw httpError(403, "Not your request");

  request.status = "dismissed";
  request.trainerNote = req.body.trainerNote || "Request dismissed by trainer.";
  request.fulfilledAt = new Date();
  await request.save();
  res.json({ message: "Request dismissed.", request });
});

// Diet recommendations placeholder
exports.dietRecommendation = asyncHandler(async (req, res) => {
  res.json({
    available: false,
    message:
      "Diet recommendations are deferred and will be implemented in the Dietitian Phase.",
    memberId: req.params.memberId,
  });
});
