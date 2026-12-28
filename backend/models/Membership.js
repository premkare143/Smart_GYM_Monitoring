const mongoose = require("mongoose");

const membershipSchema = new mongoose.Schema(
  {
    memberId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true,
    },
    planId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "MembershipPlan",
      required: true,
    },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true }, // Next due date
    status: {
      type: String,
      enum: ["Active", "Due soon", "Overdue", "Deactivated"],
      default: "Active",
    },
    lastPaymentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Payment",
      default: null,
    },
    deactivatedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

membershipSchema.index({ status: 1, endDate: 1 });

membershipSchema.set("toJSON", {
  transform: (_doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model("Membership", membershipSchema);
