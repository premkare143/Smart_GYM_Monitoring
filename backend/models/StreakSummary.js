const mongoose = require("mongoose");

const streakSummarySchema = new mongoose.Schema(
  {
    memberId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    currentStreak: { type: Number, default: 0 },
    longestStreak: { type: Number, default: 0 },
    lastCompletedDate: { type: String, default: null },
    totalWorkouts: { type: Number, default: 0 },
    shieldsUsedThisWeek: { type: Number, default: 0 },
    earnedMilestones: [{ type: Number }],
  },
  { timestamps: true }
);

module.exports = mongoose.model("StreakSummary", streakSummarySchema);
