const mongoose = require("mongoose");

const weightLogSchema = new mongoose.Schema(
  {
    memberId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    date: { type: String, required: true },
    weightKg: { type: Number, required: true, min: 30, max: 250 },
    note: { type: String, default: "" },
  },
  { timestamps: true }
);

weightLogSchema.index({ memberId: 1, date: 1 }, { unique: true });

module.exports = mongoose.model("WeightLog", weightLogSchema);
