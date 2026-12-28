const mongoose = require("mongoose");

const dietLogSchema = new mongoose.Schema(
  {
    memberId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    planId: { type: mongoose.Schema.Types.ObjectId, ref: "DietPlan", default: null },
    date: { type: String, required: true }, // YYYY-MM-DD
    meals: [
      {
        mealName: { type: String, required: true },
        status: { type: String, enum: ["followed", "partly", "skipped"], required: true },
      },
    ],
    followedPct: { type: Number, default: 0 },
  },
  { timestamps: true }
);

dietLogSchema.index({ memberId: 1, date: 1 }, { unique: true });

module.exports = mongoose.model("DietLog", dietLogSchema);
