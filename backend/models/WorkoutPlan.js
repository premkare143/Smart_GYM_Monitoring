const mongoose = require("mongoose");

const exerciseSchema = new mongoose.Schema(
  {
    exerciseId: { type: String },
    name: { type: String, required: true },
    muscleGroup: { type: String, default: "" },
    equipment: [{ type: String }],
    sets: { type: Number, default: 3 },
    reps: { type: Number, default: 10 },
    restSeconds: { type: Number, default: 60 },
    weightKg: { type: Number },
    coachingNote: { type: String, default: "" },
    notes: { type: String, default: "" },
  },
  { _id: false },
);

const dayPlanSchema = new mongoose.Schema(
  {
    day: { type: String, required: true }, // e.g. "Monday"
    focus: { type: String, default: "" },
    exercises: [exerciseSchema],
  },
  { _id: false },
);

const workoutPlanSchema = new mongoose.Schema(
  {
    member: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    trainer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    version: {
      type: Number,
      required: true,
      default: 1,
    },
    generationId: {
      type: String,
      default: () => new mongoose.Types.ObjectId().toString(),
    },
    generatedAt: {
      type: Date,
      default: Date.now,
    },
    status: {
      type: String,
      enum: ["Draft", "Approved", "Archived", "pending", "under_review", "approved", "archived", "rejected"],
      default: "Draft",
    },
    source: {
      type: String,
      enum: ["manual", "ml", "progression"],
      default: "ml",
    },
    basedOnPlanId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "WorkoutPlan",
      default: null,
    },
    autoApproved: {
      type: Boolean,
      default: false,
    },
    progressionChanges: [
      {
        exerciseId: { type: String },
        exerciseName: { type: String },
        field: { type: String },
        oldValue: { type: mongoose.Schema.Types.Mixed },
        newValue: { type: mongoose.Schema.Types.Mixed },
        reason: { type: String },
      },
    ],
    modelVersion: {
      type: String,
      default: "2.1.0",
    },
    inputSnapshot: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    healthRecordVersion: {
      type: Number,
      default: 1,
    },
    fingerprint: [{ type: String }],
    similarityToPrevious: {
      type: Number,
      default: 0.0,
    },
    varietyNote: {
      type: String,
      default: null,
    },
    // true ONLY for the single active Approved plan
    isActive: {
      type: Boolean,
      default: false,
      index: true,
    },
    splitType: {
      type: String,
      default: "Push / Pull / Legs",
    },
    weeklyPlan: [dayPlanSchema],
    notes: { type: String, default: "" },
    previousPlanRef: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "WorkoutPlan",
      default: null,
    },
    approvedAt: { type: Date, default: null },
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    archivedAt: { type: Date, default: null },
    finalizedAt: { type: Date },
  },
  { timestamps: true },
);

workoutPlanSchema.index({ member: 1, version: 1 });
workoutPlanSchema.index({ member: 1, status: 1 });

workoutPlanSchema.set("toJSON", {
  transform: (_doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model("WorkoutPlan", workoutPlanSchema);
