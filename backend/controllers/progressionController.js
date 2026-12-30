const User = require("../models/User");
const WorkoutPlan = require("../models/WorkoutPlan");
const WorkoutLog = require("../models/WorkoutLog");
const HealthRecord = require("../models/HealthRecord");
const ProgressionEvent = require("../models/ProgressionEvent");
const ProgressionSettings = require("../models/ProgressionSettings");
const ExerciseRating = require("../models/ExerciseRating");
const JobRun = require("../models/JobRun");
const { notify } = require("../helper/notify");
const { asyncHandler, httpError } = require("../helper/utils");
const {
  GYM_TIMEZONE,
  OVERLOAD_WINDOW,
  MIN_DAYS_BETWEEN_CHANGES,
  MAX_VOLUME_GAIN,
  DAILY_CHANGE_CAP,
  WEEKLY_CHANGE_CAP,
  PROGRESSION_RULES,
} = require("../config/gym");

function getTodayDateStr(req) {
  if (
    process.env.ALLOW_TEST_DATE === "true" &&
    process.env.NODE_ENV !== "production" &&
    req?.headers?.["x-test-date"]
  ) {
    return String(req.headers["x-test-date"]);
  }
  return new Intl.DateTimeFormat("en-CA", { timeZone: GYM_TIMEZONE }).format(new Date());
}

function daysBetween(a, b) {
  if (!a || !b) return 999;
  return Math.floor((new Date(`${b}T00:00:00Z`) - new Date(`${a}T00:00:00Z`)) / 86400000);
}

function calcAge(dob) {
  if (!dob) return 25;
  const dt = new Date(dob);
  const now = new Date();
  let age = now.getUTCFullYear() - dt.getUTCFullYear();
  const m = now.getUTCMonth() - dt.getUTCMonth();
  if (m < 0 || (m === 0 && now.getUTCDate() < dt.getUTCDate())) age--;
  return age;
}

function classifyExercise(ex) {
  const name = String(ex.name || "").toLowerCase();
  const mg = String(ex.muscleGroup || "").toLowerCase();
  if (/core|abs|plank|crunch|mobility|stretch/.test(name + " " + mg)) return "core";
  if (/squat|deadlift|bench|press|row|pull[- ]?up|lunge/.test(name)) return "compound";
  return "isolation";
}

function isAffectedByInjury(ex, injuries) {
  if (!Array.isArray(injuries) || injuries.length === 0) return false;
  const text = `${ex.name || ""} ${ex.muscleGroup || ""}`.toLowerCase();
  for (const inj of injuries) {
    const status = String(inj.status || "active").toLowerCase();
    if (status === "recovered") continue;
    const area = String(inj.area || inj.bodyPart || inj || "").toLowerCase();
    if (!area) continue;
    if ((area.includes("knee") || area.includes("leg") || area.includes("thigh") || area.includes("calf")) &&
        /(leg|quad|hamstring|glute|calf|squat|lunge|deadlift)/.test(text)) return true;
    if (area.includes("back") && /(back|row|deadlift|squat|good morning)/.test(text)) return true;
    if (area.includes("shoulder") && /(shoulder|overhead|press|raise|fly)/.test(text)) return true;
    if (area.includes("wrist") || area.includes("elbow")) {
      if (/(curl|press|push[- ]?up|bench|tricep)/.test(text)) return true;
    }
  }
  return false;
}

function getLimits(member, health, ex, override) {
  const level = String(health?.fitnessLevel || member?.fitnessLevel || "beginner").toLowerCase();
  const goal = String(health?.fitnessGoal || member?.fitnessGoal || "general fitness").toLowerCase();
  const baseRule = PROGRESSION_RULES[level] || PROGRESSION_RULES.beginner;
  const type = classifyExercise(ex);
  const age = calcAge(member?.dob);

  let setsMax = override?.setsMax ?? baseRule.setsMax;
  let repsMax = override?.repsMax ?? baseRule.repsMax;
  if (type === "compound" && (goal.includes("strength") || goal.includes("muscle"))) {
    repsMax = Math.min(repsMax, PROGRESSION_RULES.compoundStrengthRepsMax);
    setsMax = Math.max(setsMax, 5);
  }
  if (age < 18) {
    setsMax = Math.max(2, setsMax - 1);
    repsMax = Math.max(8, repsMax - 1);
  }

  const restRule = PROGRESSION_RULES.rest[type] || PROGRESSION_RULES.rest.isolation;
  return {
    type,
    goal,
    setsMax,
    repsMax,
    baseReps: baseRule.baseReps,
    restMin: restRule.min,
    restMax: restRule.max,
    restStep: restRule.step,
  };
}

/**
 * Idempotent progression evaluation for one member on a given date (YYYY-MM-DD).
 * Never mutates the existing approved plan — creates a new version if autoProgression is ON.
 */
async function evaluateProgression(memberId, dateStr) {
  const member = await User.findById(memberId);
  if (!member || member.isActive === false || member.status === "inactive") {
    return { status: "skipped", reason: "inactive_member", changes: [] };
  }

  const activePlan = await WorkoutPlan.findOne({
    member: member._id,
    status: { $in: ["Approved", "approved"] },
    isActive: true,
  });
  if (!activePlan) {
    return { status: "skipped", reason: "no_active_plan", changes: [] };
  }

  // Idempotency guard per member + date
  const jobKey = `${member._id}:${dateStr}`;
  const existingJob = await JobRun.findOne({ jobName: "evaluate_progression", periodKey: jobKey });
  if (existingJob) {
    return { status: "already_evaluated", changes: existingJob.summary?.changes || [] };
  }

  let settings = await ProgressionSettings.findOne({ memberId: member._id });
  if (!settings) {
    settings = await ProgressionSettings.create({ memberId: member._id, autoProgression: true });
  }

  const health = await HealthRecord.findOne({ member: member._id }).sort({ version: -1 });
  const injuries = health?.injuries || [];

  // Check if inactive for 7+ days
  const recentLogs = await WorkoutLog.find({ memberId: member._id, completed: true })
    .sort({ date: -1 })
    .limit(10);
  if (recentLogs.length < OVERLOAD_WINDOW) {
    return { status: "paused", reason: "insufficient_sessions", changes: [] };
  }
  if (daysBetween(recentLogs[0].date, dateStr) >= 7) {
    return { status: "paused", reason: "inactive_7_days", changes: [] };
  }

  // Base plan lookup for lifetime volume cap (+50%)
  const basePlan = activePlan.basedOnPlanId
    ? await WorkoutPlan.findById(activePlan.basedOnPlanId)
    : activePlan;
  const baseVolMap = {};
  for (const day of basePlan?.weeklyPlan || []) {
    for (const ex of day.exercises || []) {
      const id = ex.exerciseId || ex.name;
      baseVolMap[id] = Number(ex.sets || 3) * Number(ex.reps || 10);
    }
  }

  // Count recent changes in the last 7 days for weekly cap
  const weekEvents = await ProgressionEvent.find({
    memberId: member._id,
    field: { $in: ["sets", "reps", "restSeconds"] },
  }).sort({ date: -1 }).limit(30);
  const changesThisWeek = weekEvents.filter((e) => daysBetween(e.date, dateStr) < 7).length;
  let remainingWeekly = Math.max(0, WEEKLY_CHANGE_CAP - changesThisWeek);

  const heldSet = new Set(settings.heldExercises || []);
  const newWeeklyPlan = JSON.parse(JSON.stringify(activePlan.weeklyPlan || []));
  const changes = [];
  const maxedAlerts = [];
  const heldAlerts = [];

  for (const day of newWeeklyPlan) {
    let dayChanges = 0;
    for (const ex of day.exercises || []) {
      if (remainingWeekly <= 0 || dayChanges >= DAILY_CHANGE_CAP) break;
      const exId = ex.exerciseId || ex.name;
      if (heldSet.has(exId)) continue;
      if (isAffectedByInjury(ex, injuries)) continue;

      const tSetUntil = settings.trainerSetUntil?.[exId];
      if (tSetUntil && tSetUntil > dateStr) continue;

      // Last change date check
      const lastEv = await ProgressionEvent.findOne({
        memberId: member._id,
        exerciseId: exId,
        field: { $in: ["sets", "reps", "restSeconds"] },
      }).sort({ date: -1 });
      if (lastEv && daysBetween(lastEv.date, dateStr) < MIN_DAYS_BETWEEN_CHANGES) continue;

      // Check ratings in last OVERLOAD_WINDOW sessions
      const ratings = await ExerciseRating.find({ memberId: member._id, exerciseId: exId })
        .sort({ date: -1 })
        .limit(OVERLOAD_WINDOW);
      const hardCount = ratings.filter((r) => r.rating === "too_hard").length;
      if (hardCount >= 2) {
        if (!heldSet.has(exId)) {
          heldSet.add(exId);
          heldAlerts.push(ex.name);
        }
        continue;
      }
      if (ratings.some((r) => r.rating === "too_hard")) continue;

      const limits = getLimits(member, health, ex, settings.ceilingOverrides?.[exId]);
      const baseVol = baseVolMap[exId] || (Number(ex.sets || 3) * Number(ex.reps || 10));
      const curSets = Number(ex.sets || 3);
      const curReps = Number(ex.reps || 10);
      const curRest = Number(ex.restSeconds || 60);
      const curVol = curSets * curReps;

      // Lifetime volume cap check (+50%)
      if (curVol >= baseVol * (1 + MAX_VOLUME_GAIN)) {
        maxedAlerts.push({ exId, name: ex.name, curSets, curReps });
        continue;
      }

      let field = null;
      let oldValue = null;
      let newValue = null;
      let reason = "";

      // Order: (1) reps +1, (2) sets +1 & reset reps, (3) rest adjustment by goal
      if (curReps < limits.repsMax) {
        field = "reps";
        oldValue = curReps;
        newValue = curReps + 1;
        ex.reps = newValue;
        reason = "Completed window without difficulty: +1 rep";
      } else if (curSets < limits.setsMax) {
        field = "sets";
        oldValue = curSets;
        newValue = curSets + 1;
        ex.sets = newValue;
        ex.reps = limits.baseReps;
        reason = "Reached rep ceiling: +1 set and reset reps";
      } else if (limits.goal.includes("weight") || limits.goal.includes("general")) {
        const nextRest = Math.max(limits.restMin, curRest + PROGRESSION_RULES.weightLossRestStep);
        if (nextRest < curRest) {
          field = "restSeconds";
          oldValue = curRest;
          newValue = nextRest;
          ex.restSeconds = newValue;
          reason = "Reached set ceiling: shortened rest period for goal";
        }
      } else if (limits.type === "compound") {
        const nextRest = Math.min(limits.restMax, curRest + limits.restStep);
        if (nextRest > curRest) {
          field = "restSeconds";
          oldValue = curRest;
          newValue = nextRest;
          ex.restSeconds = newValue;
          reason = "Reached set ceiling: increased rest for compound strength";
        }
      }

      if (field) {
        changes.push({
          exerciseId: exId,
          exerciseName: ex.name,
          field,
          oldValue,
          newValue,
          reason,
        });
        dayChanges++;
        remainingWeekly--;
      }
    }
  }

  // Persist auto-held exercises
  if (heldAlerts.length > 0) {
    settings.heldExercises = Array.from(heldSet);
    await settings.save();
    if (activePlan.trainer) {
      for (const name of heldAlerts) {
        await notify({
          userId: activePlan.trainer,
          role: "trainer",
          type: "progression_held",
          title: `Member finds ${name} hard`,
          body: `${member.name} rated ${name} as Too hard twice. Exercise is held.`,
          relatedType: "member",
          relatedId: member._id,
          dedupeKey: `prog_hold:${member._id}:${name}:${dateStr}`,
        });
      }
    }
  }

  // Maxed notifications
  for (const mx of maxedAlerts) {
    const dk = `maxed:${member._id}:${mx.exId}`;
    const already = await ProgressionEvent.exists({ dedupeKey: dk });
    if (!already) {
      await ProgressionEvent.create({
        memberId: member._id,
        planId: activePlan._id,
        basedOnPlanId: basePlan?._id || activePlan._id,
        exerciseId: mx.exId,
        exerciseName: mx.name,
        field: "maxed",
        before: `${mx.curSets}x${mx.curReps}`,
        after: "Maxed",
        rule: "MAX_VOLUME_GAIN=0.5",
        date: dateStr,
        dedupeKey: dk,
      });
      if (activePlan.trainer) {
        await notify({
          userId: activePlan.trainer,
          role: "trainer",
          type: "progression_maxed",
          title: `${mx.name} reached progression limit`,
          body: `Exercise ${mx.name} reached its progression limit. Consider a heavier variation.`,
          relatedType: "member",
          relatedId: member._id,
          dedupeKey: dk,
        });
      }
    }
  }

  let newPlan = null;
  if (changes.length > 0 && settings.autoProgression) {
    const nextVersion = (activePlan.version || 1) + 1;
    // Archive previous active plan (immutable history)
    activePlan.status = "Archived";
    activePlan.isActive = false;
    activePlan.archivedAt = new Date();
    await activePlan.save();

    newPlan = await WorkoutPlan.create({
      member: member._id,
      trainer: activePlan.trainer,
      version: nextVersion,
      status: "Approved",
      isActive: true,
      source: "progression",
      basedOnPlanId: basePlan?._id || activePlan._id,
      previousPlanRef: activePlan._id,
      autoApproved: true,
      approvedBy: activePlan.approvedBy || activePlan.trainer,
      approvedAt: new Date(),
      splitType: activePlan.splitType,
      weeklyPlan: newWeeklyPlan,
      notes: activePlan.notes,
      healthRecordVersion: health?.version || activePlan.healthRecordVersion || 1,
      progressionChanges: changes,
    });

    for (const ch of changes) {
      const dk = `prog:${member._id}:${ch.exerciseId}:${ch.field}:${dateStr}`;
      await ProgressionEvent.findOneAndUpdate(
        { dedupeKey: dk },
        {
          $setOnInsert: {
            memberId: member._id,
            planId: newPlan._id,
            basedOnPlanId: basePlan?._id || activePlan._id,
            exerciseId: ch.exerciseId,
            exerciseName: ch.exerciseName,
            field: ch.field,
            before: ch.oldValue,
            after: ch.newValue,
            rule: ch.reason,
            windowSessions: OVERLOAD_WINDOW,
            date: dateStr,
            dedupeKey: dk,
          },
        },
        { upsert: true }
      );
    }

    // Notify member and trainer
    const summaryLine = changes
      .slice(0, 3)
      .map((c) => `${c.exerciseName} ${c.field}: ${c.oldValue} -> ${c.newValue}`)
      .join(", ");
    await notify({
      userId: member._id,
      role: "member",
      type: "plan_progressed",
      title: "Your workout plan was updated",
      body: summaryLine,
      relatedType: "workout_plan",
      relatedId: newPlan._id,
      dedupeKey: `plan_prog:${newPlan._id}`,
    });
    if (activePlan.trainer) {
      await notify({
        userId: activePlan.trainer,
        role: "trainer",
        type: "trainer_progression_digest",
        title: `${member.name}: ${changes.length} exercise(s) progressed`,
        body: summaryLine,
        relatedType: "member",
        relatedId: member._id,
        dedupeKey: `t_prog:${newPlan._id}`,
      });
    }
  }

  await JobRun.findOneAndUpdate(
    { jobName: "evaluate_progression", periodKey: jobKey },
    { $set: { status: "completed", summary: { changes: changes.length, autoApplied: Boolean(newPlan) } } },
    { upsert: true }
  );

  return {
    status: newPlan ? "progressed" : changes.length > 0 ? "suggested" : "no_change",
    changes,
    newPlanId: newPlan?._id || null,
    autoProgression: settings.autoProgression,
  };
}

async function assertTrainerOrOwner(req, memberId, write = false) {
  const member = await User.findById(memberId);
  if (!member) throw httpError(404, "Member not found");
  if (req.user.role === "owner") {
    if (write) throw httpError(403, "Owner is read-only for progression controls.");
    return member;
  }
  if (req.user.role !== "trainer" || String(member.assignedTrainer || "") !== String(req.user._id)) {
    throw httpError(403, "You can only manage progression for your own members.");
  }
  return member;
}

// ── Routes ────────────────────────────────────────────────────────────────────

exports.getProgressionSettings = asyncHandler(async (req, res) => {
  await assertTrainerOrOwner(req, req.params.id, false);
  let settings = await ProgressionSettings.findOne({ memberId: req.params.id });
  if (!settings) {
    settings = await ProgressionSettings.create({ memberId: req.params.id, autoProgression: true });
  }
  res.json({ settings });
});

exports.updateProgressionSettings = asyncHandler(async (req, res) => {
  await assertTrainerOrOwner(req, req.params.id, true);
  let settings = await ProgressionSettings.findOne({ memberId: req.params.id });
  if (!settings) settings = new ProgressionSettings({ memberId: req.params.id });
  if (req.body.autoProgression !== undefined) settings.autoProgression = Boolean(req.body.autoProgression);
  if (req.body.ceilingOverrides && typeof req.body.ceilingOverrides === "object") {
    settings.ceilingOverrides = req.body.ceilingOverrides;
  }
  await settings.save();
  res.json({ settings });
});

exports.toggleHoldExercise = asyncHandler(async (req, res) => {
  await assertTrainerOrOwner(req, req.params.id, true);
  const { exerciseId, hold } = req.body;
  if (!exerciseId) throw httpError(400, "exerciseId is required");
  let settings = await ProgressionSettings.findOne({ memberId: req.params.id });
  if (!settings) settings = await ProgressionSettings.create({ memberId: req.params.id });
  const set = new Set(settings.heldExercises || []);
  if (hold) set.add(exerciseId);
  else set.delete(exerciseId);
  settings.heldExercises = Array.from(set);
  await settings.save();
  res.json({ settings });
});

exports.revertProgression = asyncHandler(async (req, res) => {
  const member = await assertTrainerOrOwner(req, req.params.id, true);
  const current = await WorkoutPlan.findOne({
    member: member._id,
    status: { $in: ["Approved", "approved"] },
    isActive: true,
  });
  if (!current || !current.previousPlanRef) {
    throw httpError(400, "No previous plan version available to revert.");
  }
  const prev = await WorkoutPlan.findById(current.previousPlanRef);
  if (!prev) throw httpError(404, "Previous plan version not found.");

  current.status = "Archived";
  current.isActive = false;
  current.archivedAt = new Date();
  await current.save();

  prev.status = "Approved";
  prev.isActive = true;
  prev.archivedAt = null;
  await prev.save();

  await ProgressionEvent.create({
    memberId: member._id,
    planId: prev._id,
    basedOnPlanId: current._id,
    exerciseId: "plan",
    exerciseName: "Full Plan",
    field: "revert",
    before: `v${current.version}`,
    after: `v${prev.version}`,
    rule: "Trainer reverted to previous version",
    date: getTodayDateStr(req),
  });

  res.json({ message: `Reverted to plan v${prev.version}`, activePlan: prev });
});

exports.getMemberProgressionEvents = asyncHandler(async (req, res) => {
  await assertTrainerOrOwner(req, req.params.id, false);
  const events = await ProgressionEvent.find({ memberId: req.params.id }).sort({ date: -1, createdAt: -1 }).limit(100);
  const settings = await ProgressionSettings.findOne({ memberId: req.params.id });
  const activePlan = await WorkoutPlan.findOne({
    member: req.params.id,
    status: { $in: ["Approved", "approved"] },
    isActive: true,
  });
  res.json({ settings, activePlan, events });
});

exports.getOwnerProgressionSummary = asyncHandler(async (req, res) => {
  const members = await User.find({ role: "member" })
    .populate("assignedTrainer", "name surname")
    .select("name surname userId assignedTrainer");
  const rows = [];
  let progressing = 0;
  let held = 0;
  let maxed = 0;

  for (const m of members) {
    const settings = await ProgressionSettings.findOne({ memberId: m._id });
    const events = await ProgressionEvent.find({ memberId: m._id }).sort({ date: -1 }).limit(20);
    const hasMaxed = events.some((e) => e.field === "maxed");
    const heldCount = settings?.heldExercises?.length || 0;
    const changeCount = events.filter((e) => ["sets", "reps", "restSeconds"].includes(e.field)).length;
    if (changeCount > 0) progressing++;
    if (heldCount > 0) held++;
    if (hasMaxed) maxed++;
    rows.push({
      memberId: m._id,
      name: `${m.name} ${m.surname || ""}`.trim(),
      userId: m.userId,
      trainer: m.assignedTrainer ? `${m.assignedTrainer.name} ${m.assignedTrainer.surname || ""}`.trim() : "-",
      autoProgression: settings?.autoProgression ?? true,
      heldCount,
      changeCount,
      hasMaxed,
      lastEventDate: events[0]?.date || null,
    });
  }
  res.json({ cards: { progressing, held, maxed }, members: rows });
});

exports.rateExercise = asyncHandler(async (req, res) => {
  const { exerciseId, exerciseName, rating, planId } = req.body;
  if (!exerciseId || !["too_easy", "just_right", "too_hard"].includes(rating)) {
    throw httpError(400, "Valid exerciseId and rating (too_easy, just_right, too_hard) required.");
  }
  const today = getTodayDateStr(req);
  const doc = await ExerciseRating.findOneAndUpdate(
    { memberId: req.user._id, exerciseId, date: today },
    { $set: { exerciseName: exerciseName || "", rating, planId: planId || null } },
    { upsert: true, new: true }
  );
  res.json({ rating: doc });
});

exports.evaluateProgression = evaluateProgression;
