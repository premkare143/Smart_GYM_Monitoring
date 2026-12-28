const mongoose = require("mongoose");

const adherenceReportSchema = new mongoose.Schema(
  {
    memberId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    trainerId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    dietitianId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    weekStart: { type: String, required: true }, // YYYY-MM-DD (Monday)
    weekEnd: { type: String, required: true },   // YYYY-MM-DD (Sunday)
    plannedWorkoutDays: { type: Number, default: 0 },
    completedWorkoutDays: { type: Number, default: 0 },
    workoutAdherencePct: { type: Number, default: null },
    missedDays: [{ type: String }],
    shieldUsed: { type: Boolean, default: false },
    currentStreak: { type: Number, default: 0 },
    longestStreak: { type: Number, default: 0 },
    dietMealsPlanned: { type: Number, default: 0 },
    dietFollowed: { type: Number, default: 0 },
    dietPartly: { type: Number, default: 0 },
    dietSkipped: { type: Number, default: 0 },
    dietAdherencePct: { type: Number, default: null },
    supplementAdherencePct: { type: Number, default: null },
    weightStartKg: { type: Number, default: null },
    weightEndKg: { type: Number, default: null },
    weightChangeKg: { type: Number, default: null },
    workoutRisk: { type: String, enum: ["On track", "Needs attention", "At risk", "No plan"], default: "No plan" },
    dietRisk: { type: String, enum: ["On track", "Needs attention", "At risk", "No plan"], default: "No plan" },
    overallRisk: { type: String, enum: ["On track", "Needs attention", "At risk", "No plan"], default: "No plan" },
    flags: [{ type: String }],
    summaryText: { type: String, default: "" },
  },
  { timestamps: true }
);

adherenceReportSchema.index({ memberId: 1, weekStart: 1 }, { unique: true });

module.exports = mongoose.model("AdherenceReport", adherenceReportSchema);
