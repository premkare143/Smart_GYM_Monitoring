const mongoose = require("mongoose");

const mealItemSchema = new mongoose.Schema(
  {
    food: { type: String, required: true },
    category: { type: String },
    quantityGrams: { type: Number },
    unit: { type: String },
    calories: { type: Number, default: 0 },
    proteinG: { type: Number, default: 0 },
    carbsG: { type: Number, default: 0 },
    fatG: { type: Number, default: 0 },
  },
  { _id: false }
);

const mealSchema = new mongoose.Schema(
  {
    mealName: { type: String, required: true },
    mealTime: { type: String },
    items: [mealItemSchema],
    totalCalories: { type: Number, default: 0 },
    totalProteinG: { type: Number, default: 0 },
    totalCarbsG: { type: Number, default: 0 },
    totalFatG: { type: Number, default: 0 },
  },
  { _id: false }
);

const dayPlanSchema = new mongoose.Schema(
  {
    day: { type: String, required: true },
    meals: [mealSchema],
    totalCalories: { type: Number, default: 0 },
    totalProteinG: { type: Number, default: 0 },
    totalCarbsG: { type: Number, default: 0 },
    totalFatG: { type: Number, default: 0 },
  },
  { _id: false }
);

const dietPlanSchema = new mongoose.Schema(
  {
    member: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    dietitian: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    requestId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "DietRequest",
      default: null,
    },
    status: {
      type: String,
      enum: ["draft", "pending", "under_review", "approved", "archived"],
      default: "draft",
    },
    source: { type: String, enum: ["manual", "ml"], default: "ml" },
    isActive: { type: Boolean, default: false },
    version: { type: Number, default: 1 },
    dietPreference: { type: String, default: "vegetarian" },
    targets: {
      dailyCalories: { type: Number },
      dailyProteinG: { type: Number },
      dailyCarbsG: { type: Number },
      dailyFatG: { type: Number },
      formula: { type: String },
    },
    days: [dayPlanSchema],
    meals: [mealSchema], // Legacy compatibility
    foodIds: [{ type: String }],
    healthRecordVersion: { type: Number, default: 1 },
    inputSnapshot: { type: mongoose.Schema.Types.Mixed, default: {} },
    allergensApplied: [{ type: String }],
    conditionNotes: [{ type: String }],
    varietyNote: { type: String, default: null },
    similarityToPrevious: { type: Number, default: 0 },
    notes: { type: String },
    previousPlanRef: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "DietPlan",
      default: null,
    },
    finalizedAt: { type: Date },
  },
  { timestamps: true }
);

dietPlanSchema.index({ member: 1, status: 1 });
dietPlanSchema.index({ dietitian: 1, status: 1 });

dietPlanSchema.set("toJSON", {
  transform: (_doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model("DietPlan", dietPlanSchema);
