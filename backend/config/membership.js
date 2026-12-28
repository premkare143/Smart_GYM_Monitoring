module.exports = {
  REMINDER_DAYS_BEFORE: 5,
  GRACE_DAYS_AFTER_DUE: 5,
  NO_MEMBERSHIP_GRACE_DAYS: 7,
  PAYMENT_METHODS: [
    { key: "cash", label: "Cash at gym", enabled: true, instructions: "Pay cash at the gym front desk." },
    { key: "upi", label: "UPI", enabled: true, instructions: "Pay via UPI and share the UTR/reference number." },
    { key: "card", label: "Card at counter", enabled: true, instructions: "Pay by debit/credit card at the gym counter." },
    { key: "bank_transfer", label: "Bank transfer", enabled: true, instructions: "Transfer to the gym bank account and share the reference." },
    { key: "other", label: "Other", enabled: true, instructions: "Specify payment method (e.g. Cheque) and reference detail." },
  ],
  DEFAULT_PLANS: [
    { name: "Monthly", durationDays: 30, fee: 1500, isActive: true },
    { name: "Quarterly", durationDays: 90, fee: 4000, isActive: true },
    { name: "Half-yearly", durationDays: 180, fee: 7500, isActive: true },
    { name: "Yearly", durationDays: 365, fee: 14000, isActive: true },
  ],
};
