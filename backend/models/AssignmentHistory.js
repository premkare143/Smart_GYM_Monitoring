const mongoose = require("mongoose");

// Records every trainer/dietitian assignment for a member (never deleted)
const assignmentHistorySchema = new mongoose.Schema(
  {
    member: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    // "trainer" or "dietitian"
    role: {
      type: String,
      enum: ["trainer", "dietitian"],
      required: true,
    },
    person: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    timeSlot: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "TimeSlot",
      default: null,
    },
    shift: { type: String }, // for dietitian records
    fromDate: { type: Date, required: true },
    toDate: { type: Date }, // null = still active
    reason: { type: String }, // e.g. "Trainer left", "Change request approved"
    changeRequest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ChangeRequest",
      default: null,
    },
  },
  { timestamps: true },
);

assignmentHistorySchema.set("toJSON", {
  transform: (_doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model("AssignmentHistory", assignmentHistorySchema);
