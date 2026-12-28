const mongoose = require("mongoose");

const dietRequestSchema = new mongoose.Schema(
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
    kind: {
      type: String,
      enum: ["initial", "new_plan", "change_current", "goal_or_health_changed"],
      default: "new_plan",
    },
    note: { type: String, default: "" },
    status: {
      type: String,
      enum: ["Open", "Completed", "Cancelled"],
      default: "Open",
    },
    completedAt: { type: Date, default: null },
    resultingDietPlanId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "DietPlan",
      default: null,
    },
  },
  { timestamps: true }
);

dietRequestSchema.index({ member: 1, status: 1 });
dietRequestSchema.index({ dietitian: 1, status: 1 });

dietRequestSchema.set("toJSON", {
  transform: (_doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model("DietRequest", dietRequestSchema);
