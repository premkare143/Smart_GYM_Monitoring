const mongoose = require("mongoose");

const progressionEventSchema = new mongoose.Schema(
  {
    memberId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    planId: { type: mongoose.Schema.Types.ObjectId, ref: "WorkoutPlan", required: true },
    basedOnPlanId: { type: mongoose.Schema.Types.ObjectId, ref: "WorkoutPlan", default: null },
    exerciseId: { type: String, required: true },
    exerciseName: { type: String, required: true },
    field: { type: String, enum: ["sets", "reps", "restSeconds", "revert", "hold", "maxed"], required: true },
    before: { type: mongoose.Schema.Types.Mixed, required: true },
    after: { type: mongoose.Schema.Types.Mixed, required: true },
    rule: { type: String, default: "" },
    windowSessions: { type: Number, default: 3 },
    date: { type: String, required: true, index: true }, // YYYY-MM-DD
    dedupeKey: { type: String, unique: true, sparse: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("ProgressionEvent", progressionEventSchema);
