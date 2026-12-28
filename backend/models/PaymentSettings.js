const mongoose = require("mongoose");

const paymentSettingsSchema = new mongoose.Schema(
  {
    methods: [
      {
        key: { type: String, enum: ["cash", "upi", "card", "bank_transfer", "other"], required: true },
        label: { type: String, required: true },
        enabled: { type: Boolean, default: true },
        instructions: { type: String, default: "" },
      },
    ],
    note: { type: String, default: "" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("PaymentSettings", paymentSettingsSchema);
