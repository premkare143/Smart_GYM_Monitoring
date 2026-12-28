const User = require("../models/User");
const HealthRecord = require("../models/HealthRecord");
const WorkoutPlan = require("../models/WorkoutPlan");
const DietPlan = require("../models/DietPlan");
const SupplementSuggestion = require("../models/SupplementSuggestion");
const WorkoutLog = require("../models/WorkoutLog");
const StreakSummary = require("../models/StreakSummary");
const DietLog = require("../models/DietLog");
const WeightLog = require("../models/WeightLog");
const AdherenceReport = require("../models/AdherenceReport");
const AssignmentHistory = require("../models/AssignmentHistory");
const HandoverRecord = require("../models/HandoverRecord");
const { notify } = require("./notify");

async function createHandoverSnapshot({ memberId, kind, fromStaffId, toStaffId, requestId = null, reason = "", asOfDate = new Date() }) {
  const member = await User.findById(memberId).select("name surname userId gender dob email mobile address").lean();
  const healthHistory = await HealthRecord.find({ memberId }).sort({ version: -1 }).lean();
  const assignmentHistory = await AssignmentHistory.find({ member: memberId, role: kind }).sort({ fromDate: -1 }).lean();
  const weights = await WeightLog.find({ memberId }).sort({ date: -1 }).limit(20).lean();
  const cutoffDateStr = new Date(asOfDate.getTime() - 90 * 86400000).toISOString().slice(0, 10);

  let content = {
    profileSummary: member,
    healthHistory,
    assignmentHistory,
    weights,
  };

  if (kind === "trainer") {
    const workoutPlans = await WorkoutPlan.find({
      member: memberId,
      status: { $in: ["Approved", "approved", "Archived", "archived"] },
    }).sort({ version: -1 }).lean();
    const streak = await StreakSummary.findOne({ memberId }).lean();
    const workoutLogs = await WorkoutLog.find({ memberId, date: { $gte: cutoffDateStr } }).sort({ date: -1 }).lean();
    const reports = await AdherenceReport.find({ memberId }).sort({ weekStart: -1 }).limit(12).lean();
    content = { ...content, workoutPlans, streak, workoutLogs, adherenceReports: reports };
  } else {
    const dietPlans = await DietPlan.find({
      member: memberId,
      status: { $in: ["approved", "archived"] },
    }).sort({ version: -1 }).lean();
    const supplements = await SupplementSuggestion.find({
      member: memberId,
      status: { $in: ["Approved", "Archived"] },
    }).sort({ approvedAt: -1 }).lean();
    const dietLogs = await DietLog.find({ memberId, date: { $gte: cutoffDateStr } }).sort({ date: -1 }).lean();
    const reports = await AdherenceReport.find({ memberId }).sort({ weekStart: -1 }).limit(12).lean();
    content = { ...content, dietPlans, supplements, dietLogs, adherenceReports: reports };
  }

  const record = await HandoverRecord.create({
    memberId,
    kind,
    fromStaffId,
    toStaffId,
    asOfDate,
    requestId,
    reason,
    createdBy: "system",
    content,
  });

  // Notify new staff, old staff, and Owner (dedupeKey = handover id)
  await notify({
    userId: toStaffId,
    role: kind,
    type: "handover_new",
    title: `Handover record available for ${member?.name || "member"}`,
    body: "A read-only copy of the member's earlier records is now available.",
    relatedType: "handover",
    relatedId: record._id,
    dedupeKey: `handover_to:${record._id}`,
  });
  await notify({
    userId: fromStaffId,
    role: kind,
    type: "handover_old",
    title: `${member?.name || "Member"} reassigned`,
    body: "Your records are kept as a read-only copy under Former members.",
    relatedType: "handover",
    relatedId: record._id,
    dedupeKey: `handover_from:${record._id}`,
  });

  return record;
}

module.exports = { createHandoverSnapshot };
