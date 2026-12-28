const mongoose = require("mongoose");

const paymentClaimSchema = new mongoose.Schema(
  {
    memberId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    planId: { type: mongoose.Schema.Types.ObjectId, ref: "MembershipPlan", required: true },
    method: { type: String, enum: ["cash", "upi", "card", "bank_transfer", "other"], required: true },
    methodDetail: { type: String, default: "" },
    amount: { type: Number, required: true, min: 0 },
    paidOn: { type: Date, required: true, default: Date.now },
    referenceNote: { type: String, default: "" },
    status: { type: String, enum: ["Pending", "Verified", "Rejected"], default: "Pending" },
    decidedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    decidedAt: { type: Date, default: null },
    decisionNote: { type: String, default: "" },
    paymentId: { type: mongoose.Schema.Types.ObjectId, ref: "Payment", default: null },
  },
  { timestamps: true }
);

paymentClaimSchema.index({ memberId: 1, status: 1 });

module.exports = mongoose.model("PaymentClaim", paymentClaimSchema);
