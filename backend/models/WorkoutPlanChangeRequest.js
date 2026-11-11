const mongoose = require("mongoose");

// Member requests a workout plan update from their trainer
const workoutPlanChangeRequestSchema = new mongoose.Schema(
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
    reason: { type: String, required: true },
    // pending → trainer has not yet generated a new plan
    // fulfilled → trainer approved a new plan for this request
    // dismissed → trainer dismissed without a new plan
    status: {
      type: String,
      enum: ["pending", "fulfilled", "dismissed"],
      default: "pending",
    },
    // The new WorkoutPlan created by trainer to fulfil this request
    newPlanId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "WorkoutPlan",
      default: null,
    },
    trainerNote: { type: String, default: "" },
    fulfilledAt: { type: Date, default: null },
  },
  { timestamps: true }
);

workoutPlanChangeRequestSchema.set("toJSON", {
  transform: (_doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model(
  "WorkoutPlanChangeRequest",
  workoutPlanChangeRequestSchema
);

