const mongoose = require("mongoose");

const exerciseRatingSchema = new mongoose.Schema(
  {
    memberId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    planId: { type: mongoose.Schema.Types.ObjectId, ref: "WorkoutPlan", default: null },
    exerciseId: { type: String, required: true },
    exerciseName: { type: String, default: "" },
    rating: { type: String, enum: ["too_easy", "just_right", "too_hard"], default: "just_right" },
    date: { type: String, required: true }, // YYYY-MM-DD
  },
  { timestamps: true }
);

exerciseRatingSchema.index({ memberId: 1, exerciseId: 1, date: 1 }, { unique: true });

module.exports = mongoose.model("ExerciseRating", exerciseRatingSchema);
