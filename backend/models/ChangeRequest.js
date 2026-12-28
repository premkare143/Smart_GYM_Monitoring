const mongoose = require("mongoose");

const changeRequestSchema = new mongoose.Schema(
  {
    member: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    // "trainer", "dietitian", "health", or "personal"
    type: {
      type: String,
      enum: ["trainer", "dietitian", "health", "personal"],
      required: true,
      index: true,
    },
    clientRequestId: { type: String, default: null, index: true },
    reason: { type: String, required: true },
    areas: { type: mongoose.Schema.Types.Mixed, default: null }, // optional areas for health updates
    status: {
      type: String,
      enum: [
        "Pending", "Approved", "Rejected", "Completed", "Expired",
        "pending", "approved", "rejected", "completed", "expired",
      ],
      default: "Pending",
      index: true,
    },
    oldAssignee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    newAssignee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    // For health change requests (one-time edit permission per §F1)
    editUnlocked: {
      type: Boolean,
      default: false,
      index: true,
    },
    unlockExpiresAt: {
      type: Date,
      default: null,
    },
    consumedAt: {
      type: Date,
      default: null,
    },
    resultingHealthVersion: {
      type: Number,
      default: null,
    },
    proposedValues: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    ownerEditedValues: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    decidedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    decidedAt: { type: Date },
    ownerNote: { type: String }, // optional note from owner on rejection
    decisionNote: { type: String },
  },
  { timestamps: true }
);

changeRequestSchema.index({ member: 1, type: 1, status: 1 });

changeRequestSchema.set("toJSON", {
  transform: (_doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model("ChangeRequest", changeRequestSchema);
