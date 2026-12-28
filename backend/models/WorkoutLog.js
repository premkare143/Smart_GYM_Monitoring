const mongoose = require("mongoose");

const workoutLogSchema = new mongoose.Schema(
  {
    memberId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    planId: { type: mongoose.Schema.Types.ObjectId, ref: "WorkoutPlan", default: null },
    date: { type: String, required: true }, // YYYY-MM-DD in GYM_TIMEZONE
    dayName: { type: String, default: "" },
    focus: { type: String, default: "" },
    exercisesTotal: { type: Number, default: 0 },
    exercisesDone: { type: Number, default: 0 },
    completed: { type: Boolean, default: false },
    completedAt: { type: Date, default: null },
    shieldUsed: { type: Boolean, default: false },
    note: { type: String, default: "" },
  },
  { timestamps: true }
);

workoutLogSchema.index({ memberId: 1, date: 1 }, { unique: true });

module.exports = mongoose.model("WorkoutLog", workoutLogSchema);
