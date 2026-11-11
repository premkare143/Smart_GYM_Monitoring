const mongoose = require("mongoose");

const progressSchema = new mongoose.Schema(
  {
    member: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    planId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "WorkoutPlan",
      default: null,
    },
    date: { type: Date, required: true, default: Date.now },
    dateString: { type: String, index: true }, // "YYYY-MM-DD" local date string
    done: { type: Boolean, default: true },
    weightKg: { type: Number },
    note: { type: String, default: "" },
    followedWorkoutPlan: { type: Boolean, default: true },
    followedDietPlan: { type: Boolean },
  },
  { timestamps: true },
);

progressSchema.index({ member: 1, dateString: 1 }, { unique: true, sparse: true });

progressSchema.set("toJSON", {
  transform: (_doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model("Progress", progressSchema);
