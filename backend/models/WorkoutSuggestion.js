const mongoose = require("mongoose");

const exerciseSuggestionSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    targetMuscle: { type: String, default: "" },
    equipment: { type: String, default: "No equipment" },
    sets: { type: Number, default: 3 },
    reps: { type: Number, default: 10 },
    restSeconds: { type: Number, default: 60 },
    notes: { type: String, default: "" },
  },
  { _id: false }
);

const dailySuggestionSchema = new mongoose.Schema(
  {
    day: { type: String, required: true }, // e.g. "Monday"
    focus: { type: String, default: "" }, // e.g. "Chest & Triceps" or "Push"
    exercises: [exerciseSuggestionSchema],
  },
  { _id: false }
);

const workoutSuggestionSchema = new mongoose.Schema(
  {
    member: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    trainer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    status: {
      type: String,
      enum: ["pending_review", "approved", "rejected", "superseded"],
      default: "pending_review",
    },
    // If this was generated due to a member plan-change request
    planChangeRequestId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
    // Snapshot of member's health data when this suggestion was generated
    memberHealthSnapshot: {
      fitnessGoal: { type: String, default: "" },
      workoutExperience: { type: String, default: "" },
      medicalConditions: { type: String, default: "" },
      injuries: { type: String, default: "" },
      height: { type: Number, default: 0 },
      weight: { type: Number, default: 0 },
      fitnessLevel: { type: String, default: "" },
      bodyFat: { type: Number, default: 0 },
    },
    // Previous suggestion reference if regenerated/superseded
    previousSuggestionRef: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "WorkoutSuggestion",
      default: null,
    },
    aiSplitType: {
      type: String,
      default: "Push / Pull / Legs",
    },
    contraindicationsApplied: [
      {
        type: String,
      },
    ],
    // The structured suggestion drafted by AI
    suggestedSchedule: [dailySuggestionSchema],
    // Final approved schedule after trainer adjustments
    reviewedSchedule: [dailySuggestionSchema],
    trainerNotes: {
      type: String,
      default: "",
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("WorkoutSuggestion", workoutSuggestionSchema);

