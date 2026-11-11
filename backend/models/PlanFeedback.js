const mongoose = require("mongoose");

const planFeedbackSchema = new mongoose.Schema(
  {
    planId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "WorkoutPlan",
      required: true,
      index: true,
    },
    memberId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    trainerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    draftContent: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
    },
    finalContent: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
    },
    diffSummary: {
      addedExercises: [{ type: String }],
      removedExercises: [{ type: String }],
      modifiedSetsReps: [{ type: String }],
    },
    trainerNotes: {
      type: String,
      default: "",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("PlanFeedback", planFeedbackSchema);

