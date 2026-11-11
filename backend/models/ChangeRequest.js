const mongoose = require("mongoose");

const changeRequestSchema = new mongoose.Schema(
  {
    member: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    // "trainer", "dietitian", or "health"
    type: {
      type: String,
      enum: ["trainer", "dietitian", "health"],
      required: true,
    },
    reason: { type: String, required: true },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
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
    // For health change requests:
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
  { timestamps: true },
);

changeRequestSchema.set("toJSON", {
  transform: (_doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model("ChangeRequest", changeRequestSchema);
