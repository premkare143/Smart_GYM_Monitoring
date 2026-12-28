const mongoose = require("mongoose");

const PERSONAL_EDIT_WINDOW_DAYS = 7;

const personalInfoVersionSchema = new mongoose.Schema(
  {
    member: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    version: { type: Number, required: true },
    data: { type: mongoose.Schema.Types.Mixed, required: true },
    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    requestId: { type: mongoose.Schema.Types.ObjectId, ref: "ChangeRequest", default: null },
    effectiveFrom: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

personalInfoVersionSchema.index({ member: 1, version: -1 });
personalInfoVersionSchema.statics.PERSONAL_EDIT_WINDOW_DAYS = PERSONAL_EDIT_WINDOW_DAYS;

module.exports = mongoose.model("PersonalInfoVersion", personalInfoVersionSchema);
