const mongoose = require("mongoose");

// Small fingerprint of deleted/discarded unapproved drafts to prevent immediate repetition (§F3)
const planFingerprintSchema = new mongoose.Schema(
  {
    memberId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    exerciseIds: [
      {
        type: String,
        required: true,
      },
    ],
    createdAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  { timestamps: true }
);

planFingerprintSchema.index({ memberId: 1, createdAt: -1 });

planFingerprintSchema.set("toJSON", {
  transform: (_doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model("PlanFingerprint", planFingerprintSchema);
