const mongoose = require("mongoose");

const supplementLogSchema = new mongoose.Schema(
  {
    memberId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    date: { type: String, required: true },
    items: [{ name: String, taken: Boolean }],
    takenPct: { type: Number, default: 0 },
  },
  { timestamps: true }
);

supplementLogSchema.index({ memberId: 1, date: 1 }, { unique: true });

module.exports = mongoose.model("SupplementLog", supplementLogSchema);
