const mongoose = require("mongoose");

// Member requests a workout plan update or initial plan (§F2)
const planRequestSchema = new mongoose.Schema(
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
    // Kinds: "initial", "transfer", "member_request", "new_plan", "change_plan", "goal_health_changed"
    kind: {
      type: String,
      default: "member_request",
    },
    note: {
      type: String,
      default: "",
    },
    status: {
      type: String,
      enum: ["Open", "Completed", "Cancelled", "open", "completed", "cancelled"],
      default: "Open",
      index: true,
    },
    planId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "WorkoutPlan",
      default: null,
    },
    requestedAt: {
      type: Date,
      default: Date.now,
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

planRequestSchema.index({ member: 1, status: 1 });
planRequestSchema.index({ trainer: 1, status: 1 });

planRequestSchema.set("toJSON", {
  transform: (_doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model("PlanRequest", planRequestSchema);
