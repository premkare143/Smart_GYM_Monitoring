const mongoose = require("mongoose");

const supplementRequestSchema = new mongoose.Schema(
  {
    memberId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    dietitianId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    note: { type: String, default: "" },
    medicationFlag: { type: Boolean, default: false },
    pregnantOrBreastfeeding: {
      type: String,
      enum: ["yes", "no", "not_applicable"],
      default: "not_applicable",
    },
    otherHealthNote: { type: String, default: "" },
    status: {
      type: String,
      enum: ["Open", "Completed", "Cancelled"],
      default: "Open",
    },
    completedAt: { type: Date, default: null },
    supplementSuggestionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SupplementSuggestion",
      default: null,
    },
  },
  { timestamps: true }
);

supplementRequestSchema.index({ memberId: 1, status: 1 });
supplementRequestSchema.index({ dietitianId: 1, status: 1 });

supplementRequestSchema.set("toJSON", {
  transform: (_doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model("SupplementRequest", supplementRequestSchema);
