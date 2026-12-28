/**
 * Ensure every member has a Membership record (using Monthly plan if none exists)
 * and seed the 4 default MembershipPlans if missing.
 * Dry-run by default; pass --apply to execute.
 */
require("dotenv").config({ path: require("path").join(__dirname, "..", "backend", ".env") });
const mongoose = require("mongoose");
const User = require("../backend/models/User");
const MembershipPlan = require("../backend/models/MembershipPlan");
const Membership = require("../backend/models/Membership");
const Payment = require("../backend/models/Payment");
const { DEFAULT_PLANS } = require("../backend/config/membership");

const APPLY = process.argv.includes("--apply");
const DAY_MS = 24 * 60 * 60 * 1000;

async function main() {
  await mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/smart_gym");

  let monthly = await MembershipPlan.findOne({ name: "Monthly" });
  if (!monthly && APPLY) {
    await MembershipPlan.insertMany(DEFAULT_PLANS);
    monthly = await MembershipPlan.findOne({ name: "Monthly" });
  }

  const members = await User.find({ role: "member" }).select("_id name userId");
  let missing = 0;
  let created = 0;
  for (const m of members) {
    const exists = await Membership.exists({ memberId: m._id });
    if (!exists) {
      missing++;
      const latestPay = await Payment.findOne({ memberId: m._id }).sort({ paidOn: -1 });
      const start = latestPay ? new Date(latestPay.periodStart) : new Date();
      const end = latestPay ? new Date(latestPay.periodEnd) : new Date(Date.now() + 30 * DAY_MS);
      if (APPLY && monthly) {
        await Membership.create({
          memberId: m._id,
          planId: latestPay ? latestPay.planId : monthly._id,
          startDate: start,
          endDate: end,
          status: "Active",
          lastPaymentId: latestPay ? latestPay._id : null,
        });
        created++;
      }
      console.log(`${APPLY ? "CREATED" : "WOULD CREATE"} Membership for ${m.name} (${m.userId})`);
    }
  }
  console.log(`Done. Mode=${APPLY ? "APPLY" : "DRY-RUN"} TotalMembers=${members.length} Missing=${missing} Created=${created}`);
  await mongoose.disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
