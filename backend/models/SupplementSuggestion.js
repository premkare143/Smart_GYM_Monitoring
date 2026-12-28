const mongoose = require("mongoose");

const supplementItemSchema = new mongoose.Schema(
  {
    id: { type: String },
    name: { type: String, required: true },
    category: { type: String },
    reason: { type: String, required: true },
    doseRange: { type: String, required: true },
    whenToTake: { type: String, required: true },
    caution: { type: String, default: "" },
    disclaimer: {
      type: String,
      default: "Not medical advice. Check with your dietitian or doctor.",
    },
  },
  { _id: false }
);

const supplementSuggestionSchema = new mongoose.Schema(
  {
    member: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    requestId: { type: mongoose.Schema.Types.ObjectId, ref: "SupplementRequest", default: null },
    dietitianId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    status: {
      type: String,
      enum: ["Draft", "Approved", "Archived"],
      default: "Draft",
    },
    source: { type: String, enum: ["rule_catalog", "manual"], default: "rule_catalog" },
    healthRecordVersion: { type: Number, default: 1 },
    inputSnapshot: { type: mongoose.Schema.Types.Mixed, default: {} },
    items: [supplementItemSchema],
    excludedForSafety: [{ type: String }],
    consultDoctor: { type: Boolean, default: false },
    doctorConsultRequired: { type: Boolean, default: false },
    doctorMessage: { type: String, default: null },
    note: { type: String, default: "" },
    approvedAt: { type: Date, default: null },
    disclaimer: {
      type: String,
      default: "Not medical advice. Check with your dietitian or doctor.",
    },
  },
  { timestamps: true }
);

supplementSuggestionSchema.index({ member: 1, status: 1 });
supplementSuggestionSchema.index({ member: 1, createdAt: -1 });

supplementSuggestionSchema.set("toJSON", {
  transform: (_doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model("SupplementSuggestion", supplementSuggestionSchema);
