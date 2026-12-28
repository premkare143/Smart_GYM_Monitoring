const mongoose = require("mongoose");

const handoverRecordSchema = new mongoose.Schema(
  {
    memberId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    kind: { type: String, enum: ["trainer", "dietitian"], required: true, index: true },
    fromStaffId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    toStaffId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    asOfDate: { type: Date, required: true, default: Date.now },
    requestId: { type: mongoose.Schema.Types.ObjectId, ref: "ChangeRequest", default: null },
    reason: { type: String, default: "" },
    createdBy: { type: String, default: "system" },
    // Immutable snapshot copy (never live-linked, never edited/deleted)
    content: { type: mongoose.Schema.Types.Mixed, required: true },
  },
  { timestamps: true }
);

handoverRecordSchema.index({ memberId: 1, kind: 1, asOfDate: -1 });
handoverRecordSchema.index({ fromStaffId: 1, kind: 1 });
handoverRecordSchema.index({ toStaffId: 1, kind: 1 });

handoverRecordSchema.set("toJSON", {
  transform: (_doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model("HandoverRecord", handoverRecordSchema);
