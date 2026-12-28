/**
 * Migration: seed 4 default MembershipPlans if none exist, and create a Monthly
 * Membership (startDate today, endDate today + 30 days, status Active) for every
 * existing member without one. Dry-run by default; pass --apply to execute.
 */
require("dotenv").config({ path: require("path").join(__dirname, "..", "backend", ".env") });
const mongoose = require("mongoose");
const User = require("../backend/models/User");
const MembershipPlan = require("../backend/models/MembershipPlan");
const Membership = require("../backend/models/Membership");
const { DEFAULT_PLANS } = require("../backend/config/membership");

const APPLY = process.argv.includes("--apply");
const DAY_MS = 24 * 60 * 60 * 1000;

async function main() {
  await mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/smart_gym");

  let monthly = await MembershipPlan.findOne({ name: "Monthly" });
  if (!monthly && APPLY) {
    await MembershipPlan.insertMany(DEFAULT_PLANS);
    monthly = await MembershipPlan.findOne({ name: "Monthly" });
    console.log("Seeded 4 default membership plans.");
  } else if (!monthly) {
    console.log("WOULD seed 4 default membership plans.");
  }

  const members = await User.find({ role: "member" }).select("_id name userId");
  let toCreate = 0;
  let created = 0;
  const now = new Date();
  const end = new Date(now.getTime() + 30 * DAY_MS);

  for (const m of members) {
    const exists = await Membership.exists({ memberId: m._id });
    if (!exists) {
      toCreate++;
      if (APPLY && monthly) {
        await Membership.create({
          memberId: m._id,
          planId: monthly._id,
          startDate: now,
          endDate: end,
          status: "Active",
          lastPaymentId: null,
        });
        created++;
      }
      console.log(`${APPLY ? "CREATED" : "WOULD CREATE"} Monthly membership for ${m.name} (${m.userId})`);
    }
  }

  console.log(`Done. Mode=${APPLY ? "APPLY" : "DRY-RUN"} Members=${members.length} ToCreate=${toCreate} Created=${created}`);
  await mongoose.disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
