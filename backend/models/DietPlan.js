const mongoose = require("mongoose");

// Structured diet plan — ML-ready (source field, structured meals)
const mealItemSchema = new mongoose.Schema(
  {
    food: { type: String, required: true },
    quantityGrams: { type: Number },
    calories: { type: Number },
    proteinG: { type: Number },
    carbsG: { type: Number },
    fatG: { type: Number },
  },
  { _id: false },
);

const mealSchema = new mongoose.Schema(
  {
    mealName: { type: String, required: true }, // e.g. "Breakfast"
    mealTime: { type: String },                  // e.g. "07:30"
    items: [mealItemSchema],
    totalCalories: { type: Number },
  },
  { _id: false },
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
    status: {
      type: String,
      enum: ["pending", "under_review", "approved"],
      default: "pending",
    },
    // "manual" now; "ml" next semester
    source: { type: String, enum: ["manual", "ml"], default: "manual" },
    isActive: { type: Boolean, default: true },
    meals: [mealSchema],
    notes: { type: String },
    previousPlanRef: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "DietPlan",
      default: null,
    },
    finalizedAt: { type: Date },
  },
  { timestamps: true },
);

dietPlanSchema.set("toJSON", {
  transform: (_doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model("DietPlan", dietPlanSchema);
