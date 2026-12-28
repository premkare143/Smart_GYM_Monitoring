const mongoose = require("mongoose");

const dietFingerprintSchema = new mongoose.Schema(
  {
    member: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    foodIds: [{ type: String }],
  },
  { timestamps: true }
);

dietFingerprintSchema.index({ member: 1, createdAt: -1 });

module.exports = mongoose.model("DietFingerprint", dietFingerprintSchema);
