const WorkoutLog = require("../models/WorkoutLog");
const StreakSummary = require("../models/StreakSummary");
const DietLog = require("../models/DietLog");
const SupplementLog = require("../models/SupplementLog");
const WeightLog = require("../models/WeightLog");
const AdherenceReport = require("../models/AdherenceReport");
const WorkoutPlan = require("../models/WorkoutPlan");
const DietPlan = require("../models/DietPlan");
const User = require("../models/User");
const JobRun = require("../models/JobRun");
const { notify } = require("../helper/notify");
const { asyncHandler, httpError } = require("../helper/utils");
const {
  GYM_TIMEZONE,
  MIN_COMPLETION_RATIO,
  STREAK_SHIELDS_PER_WEEK,
  STREAK_MILESTONES,
  WORKOUT_RISK_AT_RISK_PCT,
  WORKOUT_RISK_NEEDS_ATTENTION_PCT,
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

function getMondayOfWeek(dateStr) {
  const dt = new Date(`${dateStr}T00:00:00Z`);
  const day = dt.getUTCDay(); // 0=Sun, 1=Mon
  const diff = day === 0 ? -6 : 1 - day;
  dt.setUTCDate(dt.getUTCDate() + diff);
  return dt.toISOString().slice(0, 10);
}

function addDays(dateStr, n) {
  const dt = new Date(`${dateStr}T00:00:00Z`);
  dt.setUTCDate(dt.getUTCDate() + n);
  return dt.toISOString().slice(0, 10);
}

function dayNameFromDate(dateStr) {
  const names = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  return names[new Date(`${dateStr}T00:00:00Z`).getUTCDay()];
}

async function recomputeStreakForMember(memberId, todayStr) {
  const logs = await WorkoutLog.find({ memberId }).sort({ date: 1 });
  const byDate = {};
  for (const l of logs) byDate[l.date] = l;

  let currentStreak = 0;
  let longestStreak = 0;
  let totalWorkouts = 0;
  let lastCompletedDate = null;
  let shieldsUsedThisWeek = 0;
  const currentWeek = getMondayOfWeek(todayStr);

  const sortedDates = logs.map((l) => l.date).sort();
  if (sortedDates.length) {
    const start = sortedDates[0];
    let shieldsByWeek = {};
    let d = start;
    while (d <= todayStr) {
      const dn = dayNameFromDate(d);
      const isRest = dn === "Sunday";
      const log = byDate[d];
      const wk = getMondayOfWeek(d);
      if (!shieldsByWeek[wk]) shieldsByWeek[wk] = 0;

      if (log?.completed) {
        currentStreak++;
        totalWorkouts++;
        lastCompletedDate = d;
        if (currentStreak > longestStreak) longestStreak = currentStreak;
      } else if (isRest) {
        // Rest day neither adds nor breaks
      } else if (d < todayStr) {
        if (shieldsByWeek[wk] < STREAK_SHIELDS_PER_WEEK && currentStreak > 0) {
          shieldsByWeek[wk]++;
          if (log && !log.shieldUsed) {
            log.shieldUsed = true;
            await log.save();
          }
          if (wk === currentWeek) shieldsUsedThisWeek = shieldsByWeek[wk];
        } else {
          currentStreak = 0;
        }
      }
      d = addDays(d, 1);
    }
  }

  let summary = await StreakSummary.findOne({ memberId });
  const prevMilestones = new Set(summary?.earnedMilestones || []);
  const earnedMilestones = Array.from(prevMilestones);
  for (const ms of STREAK_MILESTONES) {
    if (currentStreak >= ms && !prevMilestones.has(ms)) {
      earnedMilestones.push(ms);
      await notify({
        userId: memberId,
        role: "member",
        type: "streak_milestone",
        title: `${ms}-day workout streak!`,
        body: `Congratulations! You reached a ${ms}-day workout streak.`,
        dedupeKey: `streak_milestone:${ms}`,
        priority: "important",
      });
    }
  }

  if (!summary) {
    summary = await StreakSummary.create({
      memberId,
      currentStreak,
      longestStreak,
      lastCompletedDate,
      totalWorkouts,
      shieldsUsedThisWeek,
      earnedMilestones,
    });
  } else {
    summary.currentStreak = currentStreak;
    summary.longestStreak = longestStreak;
    summary.lastCompletedDate = lastCompletedDate;
    summary.totalWorkouts = totalWorkouts;
    summary.shieldsUsedThisWeek = shieldsUsedThisWeek;
    summary.earnedMilestones = earnedMilestones;
    await summary.save();
  }
  return summary;
}

function riskFromPct(pct, hasPlan) {
  if (!hasPlan || pct === null || pct === undefined) return "No plan";
  if (pct < WORKOUT_RISK_AT_RISK_PCT) return "At risk";
  if (pct < WORKOUT_RISK_NEEDS_ATTENTION_PCT) return "Needs attention";
  return "On track";
}

function worseRisk(a, b) {
  const rank = { "At risk": 3, "Needs attention": 2, "On track": 1, "No plan": 0 };
  return (rank[a] || 0) >= (rank[b] || 0) ? a : b;
}

async function generateWeeklyReportForMember(member, weekStart) {
  const weekEnd = addDays(weekStart, 6);
  const activeWorkout = await WorkoutPlan.findOne({ member: member._id, status: { $in: ["Approved", "approved"] }, isActive: true });
  const activeDiet = await DietPlan.findOne({ member: member._id, status: "approved", isActive: true });

  const wLogs = await WorkoutLog.find({ memberId: member._id, date: { $gte: weekStart, $lte: weekEnd } });
  const wByDate = {};
  for (const l of wLogs) wByDate[l.date] = l;

  let plannedWorkoutDays = 0;
  let completedWorkoutDays = 0;
  const missedDays = [];
  let shieldUsed = false;

  for (let i = 0; i < 7; i++) {
    const d = addDays(weekStart, i);
    const dn = dayNameFromDate(d);
    if (dn === "Sunday") continue;
    plannedWorkoutDays++;
    if (wByDate[d]?.completed) {
      completedWorkoutDays++;
    } else if (wByDate[d]?.shieldUsed) {
      shieldUsed = true;
    } else {
      missedDays.push(dn);
    }
  }
  const workoutAdherencePct = activeWorkout && plannedWorkoutDays > 0
    ? Math.round((completedWorkoutDays / plannedWorkoutDays) * 100)
    : null;

  const dLogs = await DietLog.find({ memberId: member._id, date: { $gte: weekStart, $lte: weekEnd } });
  let dietFollowed = 0;
  let dietPartly = 0;
  let dietSkipped = 0;
  let dietMealsPlanned = 0;
  for (const dl of dLogs) {
    for (const m of dl.meals || []) {
      dietMealsPlanned++;
      if (m.status === "followed") dietFollowed++;
      else if (m.status === "partly") dietPartly++;
      else dietSkipped++;
    }
  }
  const dietAdherencePct = activeDiet && dietMealsPlanned > 0
    ? Math.round(((dietFollowed + dietPartly * 0.5) / dietMealsPlanned) * 100)
    : null;

  const sLogs = await SupplementLog.find({ memberId: member._id, date: { $gte: weekStart, $lte: weekEnd } });
  const supplementAdherencePct = sLogs.length
    ? Math.round(sLogs.reduce((acc, s) => acc + Number(s.takenPct || 0), 0) / sLogs.length)
    : null;

  const weights = await WeightLog.find({ memberId: member._id, date: { $gte: weekStart, $lte: weekEnd } }).sort({ date: 1 });
  const weightStartKg = weights.length ? weights[0].weightKg : null;
  const weightEndKg = weights.length ? weights[weights.length - 1].weightKg : null;
  const weightChangeKg = weightStartKg !== null && weightEndKg !== null ? Number((weightEndKg - weightStartKg).toFixed(1)) : null;

  const streak = await StreakSummary.findOne({ memberId: member._id });
  const workoutRisk = riskFromPct(workoutAdherencePct, Boolean(activeWorkout));
  const dietRisk = riskFromPct(dietAdherencePct, Boolean(activeDiet));
  const overallRisk = worseRisk(workoutRisk, dietRisk);

  const flags = [];
  if (missedDays.length >= 3) flags.push(`${missedDays.length} missed workouts in a week`);
  if (activeDiet && dLogs.length === 0) flags.push("No diet check-in recorded this week");
  if (weights.length === 0) flags.push("Weight not recorded this week");

  const summaryText =
    `Completed ${completedWorkoutDays} of ${plannedWorkoutDays} planned workouts (${workoutAdherencePct ?? "N/A"}%).` +
    (dietAdherencePct !== null ? ` Followed ${dietAdherencePct}% of logged meals.` : "") +
    ` Current streak ${streak?.currentStreak || 0} days.` +
    (weightEndKg !== null ? ` Weight ${weightEndKg} kg (${weightChangeKg >= 0 ? "+" : ""}${weightChangeKg} kg).` : "") +
    (missedDays.length ? ` Needs attention: missed ${missedDays.join(", ")}.` : "");

  const report = await AdherenceReport.findOneAndUpdate(
    { memberId: member._id, weekStart },
    {
      $set: {
        trainerId: member.assignedTrainer || null,
        dietitianId: member.assignedDietitian || null,
        weekEnd,
        plannedWorkoutDays,
        completedWorkoutDays,
        workoutAdherencePct,
        missedDays,
        shieldUsed,
        currentStreak: streak?.currentStreak || 0,
        longestStreak: streak?.longestStreak || 0,
        dietMealsPlanned,
        dietFollowed,
        dietPartly,
        dietSkipped,
        dietAdherencePct,
        supplementAdherencePct,
        weightStartKg,
        weightEndKg,
        weightChangeKg,
        workoutRisk,
        dietRisk,
        overallRisk,
        flags,
        summaryText,
      },
    },
    { upsert: true, new: true }
  );

  // Notify staff if At risk (deduplicated per week)
  if (workoutRisk === "At risk" && member.assignedTrainer) {
    await notify({
      userId: member.assignedTrainer,
      role: "trainer",
      type: "adherence_alert_workout",
      title: "Member workout adherence at risk",
      body: `${member.name} ${member.surname || ""} completed ${workoutAdherencePct ?? 0}% of workouts this week.`.trim(),
      relatedType: "member",
      relatedId: member._id,
      dedupeKey: `adherence_w:${member._id}:${weekStart}`,
      priority: "important",
    });
  }
  if (dietRisk === "At risk" && member.assignedDietitian) {
    await notify({
      userId: member.assignedDietitian,
      role: "dietitian",
      type: "adherence_alert_diet",
      title: "Member diet adherence at risk",
      body: `${member.name} ${member.surname || ""} followed ${dietAdherencePct ?? 0}% of meals this week.`.trim(),
      relatedType: "member",
      relatedId: member._id,
      dedupeKey: `adherence_d:${member._id}:${weekStart}`,
      priority: "important",
    });
  }

  return report;
}

// ── Member Endpoints ──────────────────────────────────────────────────────────

exports.logTodayWorkout = asyncHandler(async (req, res) => {
  if (req.user.isActive === false || req.user.status === "inactive") {
    throw httpError(403, "Deactivated members cannot log workouts.");
  }
  const today = getTodayDateStr(req);
  if (req.body.date && String(req.body.date) !== today) {
    throw httpError(400, "Only today's workout can be completed.");
  }
  const { exercisesTotal, exercisesDone, complete, confirmPartial, note } = req.body;
  const total = Number(exercisesTotal || 0);
  const done = Number(exercisesDone || 0);

  if (complete && total > 0 && done / total < MIN_COMPLETION_RATIO && !confirmPartial) {
    throw httpError(400, `Complete at least ${Math.round(MIN_COMPLETION_RATIO * 100)}% of exercises (${Math.ceil(total * MIN_COMPLETION_RATIO)} of ${total}) or confirm partial completion.`);
  }

  const activePlan = await WorkoutPlan.findOne({ member: req.user._id, status: { $in: ["Approved", "approved"] }, isActive: true });
  const dn = dayNameFromDate(today);
  const log = await WorkoutLog.findOneAndUpdate(
    { memberId: req.user._id, date: today },
    {
      $set: {
        planId: activePlan?._id || null,
        dayName: dn,
        focus: req.body.focus || "",
        exercisesTotal: total,
        exercisesDone: done,
        completed: Boolean(complete),
        completedAt: complete ? new Date() : null,
        note: note || "",
      },
    },
    { upsert: true, new: true }
  );

  const streak = await recomputeStreakForMember(req.user._id, today);

  // Trigger automatic progressive overload evaluation after completed workout
  let progressionResult = null;
  if (complete) {
    try {
      const { evaluateProgression } = require("./progressionController");
      progressionResult = await evaluateProgression(req.user._id, today);
    } catch (_e) {
      // Non-fatal so workout logging never fails
    }
  }
  res.json({ log, streak, progressionResult });
});

async function buildMonthAttendance(memberId, monthStr, todayStr) {
  const m = /^\d{4}-\d{2}$/.test(monthStr || "") ? monthStr : todayStr.slice(0, 7);
  const [yr, mo] = m.split("-").map(Number);
  const firstDay = `${m}-01`;
  const daysInMonth = new Date(Date.UTC(yr, mo, 0)).getUTCDate();
  const lastDay = `${m}-${String(daysInMonth).padStart(2, "0")}`;

  const logs = await WorkoutLog.find({
    memberId,
    date: { $gte: firstDay, $lte: lastDay },
  }).sort({ date: 1 });
  const byDate = {};
  for (const l of logs) byDate[l.date] = l;

  const calendar = [];
  let plannedWorkoutDays = 0;
  let completedWorkoutDays = 0;
  let shieldsUsed = 0;

  for (let i = 1; i <= daysInMonth; i++) {
    const d = `${m}-${String(i).padStart(2, "0")}`;
    const dn = dayNameFromDate(d);
    const isRest = dn === "Sunday";
    const log = byDate[d];
    let state = "upcoming";
    if (isRest) state = "rest";
    else if (log?.completed) state = "done";
    else if (log?.shieldUsed) state = "shield";
    else if (d === todayStr) state = "today";
    else if (d < todayStr) state = "missed";

    if (!isRest && d <= todayStr) plannedWorkoutDays++;
    if (log?.completed) completedWorkoutDays++;
    if (log?.shieldUsed) shieldsUsed++;

    calendar.push({
      date: d,
      dayName: dn,
      state,
      focus: log?.focus || "",
      exercisesDone: log?.exercisesDone || 0,
      exercisesTotal: log?.exercisesTotal || 0,
      completedAt: log?.completedAt || null,
    });
  }

  const attendancePct = plannedWorkoutDays > 0
    ? Math.round((completedWorkoutDays / plannedWorkoutDays) * 100)
    : 0;

  return {
    month: m,
    plannedWorkoutDays,
    completedWorkoutDays,
    shieldsUsed,
    attendancePct,
    calendar,
  };
}

function buildWeekStrip(logs, todayStr) {
  const weekStart = getMondayOfWeek(todayStr);
  const byDate = {};
  for (const l of logs) byDate[l.date] = l;
  const strip = [];
  for (let i = 0; i < 7; i++) {
    const d = addDays(weekStart, i);
    const dn = dayNameFromDate(d);
    const log = byDate[d];
    let state = "upcoming";
    if (dn === "Sunday") state = "rest";
    else if (log?.completed) state = "done";
    else if (log?.shieldUsed) state = "shield";
    else if (d === todayStr) state = "today";
    else if (d < todayStr) state = "missed";
    strip.push({ date: d, day: dn.slice(0, 3), state });
  }
  return strip;
}

exports.getMyStreak = asyncHandler(async (req, res) => {
  const today = getTodayDateStr(req);
  const streak = await recomputeStreakForMember(req.user._id, today);
  const weekStart = getMondayOfWeek(today);
  const logs = await WorkoutLog.find({
    memberId: req.user._id,
    date: { $gte: addDays(today, -35), $lte: today },
  }).sort({ date: -1 });
  const weekStrip = buildWeekStrip(logs, today);
  const todayLog = logs.find((l) => l.date === today) || null;
  const nextMilestone = STREAK_MILESTONES.find((ms) => ms > (streak.currentStreak || 0)) || null;
  const monthAttendance = await buildMonthAttendance(req.user._id, req.query.month || today.slice(0, 7), today);

  res.json({
    today,
    weekStart,
    streak,
    weekStrip,
    todayDone: Boolean(todayLog?.completed),
    nextMilestone,
    milestones: STREAK_MILESTONES,
    shieldsPerWeek: STREAK_SHIELDS_PER_WEEK,
    monthAttendance,
    logs,
  });
});

exports.getMyWorkoutLogs = asyncHandler(async (req, res) => {
  const today = getTodayDateStr(req);
  const from = req.query.from || addDays(today, -30);
  const to = req.query.to || today;
  const logs = await WorkoutLog.find({
    memberId: req.user._id,
    date: { $gte: from, $lte: to },
  }).sort({ date: -1 });
  res.json({ from, to, logs });
});

exports.getTrainerAttendanceSummary = asyncHandler(async (req, res) => {
  const today = getTodayDateStr(req);
  const month = req.query.month || today.slice(0, 7);
  const members = await User.find({
    role: "member",
    assignedTrainer: req.user._id,
  }).select("name surname userId status isActive shiftPeriod assignedTrainer assignedDietitian");

  const items = [];
  for (const m of members) {
    const streak = await recomputeStreakForMember(m._id, today);
    const att = await buildMonthAttendance(m._id, month, today);
    const daysSinceLast = streak.lastCompletedDate
      ? Math.round((new Date(`${today}T00:00:00Z`) - new Date(`${streak.lastCompletedDate}T00:00:00Z`)) / 86400000)
      : null;
    items.push({
      memberId: m._id,
      name: `${m.name} ${m.surname || ""}`.trim(),
      userId: m.userId,
      shiftPeriod: m.shiftPeriod,
      currentStreak: streak.currentStreak,
      longestStreak: streak.longestStreak,
      totalWorkouts: streak.totalWorkouts,
      lastWorkoutDate: streak.lastCompletedDate,
      daysAttendedThisMonth: att.completedWorkoutDays,
      plannedWorkoutDaysThisMonth: att.plannedWorkoutDays,
      attendancePctThisMonth: att.attendancePct,
      notTrained3Days: daysSinceLast === null || daysSinceLast >= 3,
      daysSinceLast,
    });
  }
  res.json({ today, month, members: items });
});

exports.getTrainerMemberAttendance = asyncHandler(async (req, res) => {
  const today = getTodayDateStr(req);
  const member = await User.findById(req.params.id).select("name surname userId assignedTrainer");
  if (!member) throw httpError(404, "Member not found");
  const isOwner = req.user.role === "owner";
  const isAssigned = String(member.assignedTrainer || "") === String(req.user._id);
  if (!isOwner && !isAssigned) {
    throw httpError(403, "You can only view attendance for your own members.");
  }
  const streak = await recomputeStreakForMember(member._id, today);
  const attendance = await buildMonthAttendance(member._id, req.query.month || today.slice(0, 7), today);
  const last30Logs = await WorkoutLog.find({
    memberId: member._id,
    date: { $gte: addDays(today, -30), $lte: today },
  }).sort({ date: -1 });
  res.json({ member, today, streak, attendance, last30Logs });
});

exports.getOwnerAttendanceSummary = asyncHandler(async (req, res) => {
  const today = getTodayDateStr(req);
  const month = req.query.month || today.slice(0, 7);
  const filter = { role: "member" };
  if (req.query.trainerId) filter.assignedTrainer = req.query.trainerId;
  if (req.query.dietitianId) filter.assignedDietitian = req.query.dietitianId;
  if (req.query.period) filter.shiftPeriod = req.query.period;

  const members = await User.find(filter)
    .populate("assignedTrainer", "name surname userId")
    .populate("assignedDietitian", "name surname userId")
    .select("name surname userId status isActive shiftPeriod assignedTrainer assignedDietitian");

  const rows = [];
  let trainedToday = 0;
  let activeStreaks = 0;
  let brokenStreaks = 0;
  let totalPct = 0;

  for (const m of members) {
    const streak = await recomputeStreakForMember(m._id, today);
    const att = await buildMonthAttendance(m._id, month, today);
    const hasPlan = Boolean(await WorkoutPlan.exists({ member: m._id, status: { $in: ["Approved", "approved"] }, isActive: true }));
    const risk = riskFromPct(att.attendancePct, hasPlan);
    if (streak.lastCompletedDate === today) trainedToday++;
    if (streak.currentStreak > 0) activeStreaks++;
    if (streak.currentStreak === 0 && streak.longestStreak > 0) brokenStreaks++;
    totalPct += att.attendancePct;

    rows.push({
      memberId: m._id,
      name: `${m.name} ${m.surname || ""}`.trim(),
      userId: m.userId,
      trainer: m.assignedTrainer ? `${m.assignedTrainer.name} ${m.assignedTrainer.surname || ""}`.trim() : "-",
      dietitian: m.assignedDietitian ? `${m.assignedDietitian.name} ${m.assignedDietitian.surname || ""}`.trim() : "-",
      shiftPeriod: m.shiftPeriod || "-",
      currentStreak: streak.currentStreak,
      longestStreak: streak.longestStreak,
      totalWorkouts: streak.totalWorkouts,
      daysAttendedThisMonth: att.completedWorkoutDays,
      plannedWorkoutDaysThisMonth: att.plannedWorkoutDays,
      attendancePctThisMonth: att.attendancePct,
      lastWorkoutDate: streak.lastCompletedDate,
      risk,
    });
  }

  let filtered = rows;
  if (req.query.risk) filtered = filtered.filter((r) => r.risk === req.query.risk);
  if (req.query.q) {
    const q = String(req.query.q).toLowerCase();
    filtered = filtered.filter((r) => r.name.toLowerCase().includes(q) || r.userId.toLowerCase().includes(q));
  }

  if (req.query.format === "csv") {
    const header = "Member,UserID,Trainer,Period,CurrentStreak,LongestStreak,DaysAttended,AttendancePct,LastWorkout,Risk\n";
    const csvRows = filtered.map((r) =>
      `"${r.name}","${r.userId}","${r.trainer}","${r.shiftPeriod}","${r.currentStreak}","${r.longestStreak}","${r.daysAttendedThisMonth}","${r.attendancePctThisMonth}","${r.lastWorkoutDate || ""}","${r.risk}"`
    );
    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", `attachment; filename="attendance_${month}.csv"`);
    return res.send(header + csvRows.join("\n"));
  }

  const topStreaks = [...rows].sort((a, b) => b.currentStreak - a.currentStreak).slice(0, 5);
  const brokenList = rows.filter((r) => r.currentStreak === 0 && r.longestStreak > 0);

  res.json({
    today,
    month,
    cards: {
      trainedToday,
      avgAttendancePct: rows.length ? Math.round(totalPct / rows.length) : 0,
      activeStreaks,
      brokenStreaks,
    },
    members: filtered,
    topStreaks,
    brokenList,
  });
});

exports.logTodayDiet = asyncHandler(async (req, res) => {
  const today = getTodayDateStr(req);
  const meals = Array.isArray(req.body.meals) ? req.body.meals : [];
  if (!meals.length) throw httpError(400, "meals array is required");
  let score = 0;
  for (const m of meals) {
    if (m.status === "followed") score += 1;
    else if (m.status === "partly") score += 0.5;
  }
  const followedPct = Math.round((score / meals.length) * 100);
  const activeDiet = await DietPlan.findOne({ member: req.user._id, status: "approved", isActive: true });
  const log = await DietLog.findOneAndUpdate(
    { memberId: req.user._id, date: today },
    { $set: { planId: activeDiet?._id || null, meals, followedPct } },
    { upsert: true, new: true }
  );
  res.json({ log });
});

exports.logTodaySupplements = asyncHandler(async (req, res) => {
  const today = getTodayDateStr(req);
  const items = Array.isArray(req.body.items) ? req.body.items : [];
  const taken = items.filter((i) => i.taken).length;
  const takenPct = items.length ? Math.round((taken / items.length) * 100) : 0;
  const log = await SupplementLog.findOneAndUpdate(
    { memberId: req.user._id, date: today },
    { $set: { items, takenPct } },
    { upsert: true, new: true }
  );
  res.json({ log });
});

exports.logWeight = asyncHandler(async (req, res) => {
  const today = getTodayDateStr(req);
  const w = Number(req.body.weightKg);
  if (isNaN(w) || w < 30 || w > 250) throw httpError(400, "Weight must be between 30 and 250 kg.");
  const log = await WeightLog.findOneAndUpdate(
    { memberId: req.user._id, date: today },
    { $set: { weightKg: w, note: req.body.note || "" } },
    { upsert: true, new: true }
  );
  res.json({ log });
});

exports.getMyProgress = asyncHandler(async (req, res) => {
  const today = getTodayDateStr(req);
  const streak = await recomputeStreakForMember(req.user._id, today);
  const weights = await WeightLog.find({ memberId: req.user._id }).sort({ date: -1 }).limit(8);
  const reports = await AdherenceReport.find({ memberId: req.user._id }).sort({ weekStart: -1 }).limit(4);
  res.json({ today, streak, weights, reports });
});

// ── Owner / Trainer / Dietitian Endpoints ─────────────────────────────────────

exports.runWeeklyAdherenceJob = asyncHandler(async (req, res) => {
  const today = getTodayDateStr(req);
  const weekStart = req.body.weekStart || getMondayOfWeek(today);
  const members = await User.find({ role: "member", isActive: { $ne: false } });
  const reports = [];
  for (const m of members) {
    const r = await generateWeeklyReportForMember(m, weekStart);
    reports.push(r);
  }
  const jobRun = await JobRun.findOneAndUpdate(
    { jobName: "weekly_adherence", periodKey: weekStart },
    { $set: { status: "completed", summary: { count: reports.length } } },
    { upsert: true, new: true }
  );
  res.json({ weekStart, count: reports.length, jobRun });
});

exports.getOverview = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.user.role === "trainer") filter.trainerId = req.user._id;
  if (req.user.role === "dietitian") filter.dietitianId = req.user._id;
  if (req.query.weekStart) filter.weekStart = req.query.weekStart;
  if (req.query.risk) filter.overallRisk = req.query.risk;

  const reports = await AdherenceReport.find(filter)
    .populate("memberId", "name surname userId shiftPeriod")
    .sort({ weekStart: -1, overallRisk: 1 });
  const lastJobs = await JobRun.find({}).sort({ updatedAt: -1 }).limit(5);
  const counts = {
    "On track": reports.filter((r) => r.overallRisk === "On track").length,
    "Needs attention": reports.filter((r) => r.overallRisk === "Needs attention").length,
    "At risk": reports.filter((r) => r.overallRisk === "At risk").length,
    "No plan": reports.filter((r) => r.overallRisk === "No plan").length,
  };
  res.json({ counts, reports, lastJobs });
});

exports.exportReportsCsv = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.user.role === "trainer") filter.trainerId = req.user._id;
  if (req.user.role === "dietitian") filter.dietitianId = req.user._id;
  const reports = await AdherenceReport.find(filter).populate("memberId", "name surname userId").sort({ weekStart: -1 });
  const header = "WeekStart,Member,UserID,WorkoutPct,DietPct,Streak,Risk,Summary\n";
  const rows = reports.map((r) =>
    `"${r.weekStart}","${r.memberId?.name || ""} ${r.memberId?.surname || ""}","${r.memberId?.userId || ""}","${r.workoutAdherencePct ?? ""}","${r.dietAdherencePct ?? ""}","${r.currentStreak}","${r.overallRisk}","${String(r.summaryText || "").replace(/"/g, '""')}"`
  );
  res.setHeader("Content-Type", "text/csv");
  res.setHeader("Content-Disposition", 'attachment; filename="adherence_reports.csv"');
  res.send(header + rows.join("\n"));
});

exports.recomputeStreakForMember = recomputeStreakForMember;
exports.generateWeeklyReportForMember = generateWeeklyReportForMember;
