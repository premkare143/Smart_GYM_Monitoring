const mongoose = require("mongoose");

const injuryAreaList = [
  "lower back",
  "upper back",
  "neck",
  "shoulder",
  "elbow",
  "wrist",
  "hip",
  "knee",
  "ankle",
  "other",
];

const healthRecordSchema = new mongoose.Schema(
  {
    memberId: {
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
    isCurrent: {
      type: Boolean,
      default: true,
      index: true,
    },
    heightCm: { type: Number, required: true },
    weightKg: { type: Number, required: true },
    bodyFatPct: { type: Number },
    fitnessLevel: {
      type: String,
      enum: ["Beginner", "Intermediate", "Advanced", "beginner", "intermediate", "advanced"],
      default: "Beginner",
    },
    goal: {
      type: String,
      default: "General Fitness",
    },
    goalOther: { type: String },
    experienceLevel: { type: String, default: "none" },
    daysPerWeek: { type: Number, default: 3 },
    dietPreference: { type: String, default: "vegetarian" },
    dietaryRestrictions: [{ type: String }],
    allergies: [{ type: String }],
    conditions: [
      {
        name: { type: String, required: true },
        status: { type: String, enum: ["active", "recovered"], default: "active" },
        since: { type: Date, default: Date.now },
        resolvedOn: { type: Date },
        notes: { type: String, default: "" },
      },
    ],
    injuries: [
      {
        area: {
          type: String,
          enum: injuryAreaList,
          required: true,
        },
        severity: { type: String, default: "mild" },
        status: { type: String, enum: ["active", "recovered"], default: "active" },
        since: { type: Date, default: Date.now },
        recoveredOn: { type: Date },
        notes: { type: String, default: "" },
      },
    ],
    effectiveFrom: { type: Date, default: Date.now },
    changedBy: {
      role: { type: String, required: true },
      userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    },
    reason: { type: String, default: "Initial profile submission" },
    requestId: { type: mongoose.Schema.Types.ObjectId, ref: "ChangeRequest", default: null },
  },
  { timestamps: true }
);

healthRecordSchema.index({ memberId: 1, version: 1 }, { unique: true });

healthRecordSchema.set("toJSON", {
  transform: (_doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model("HealthRecord", healthRecordSchema);

