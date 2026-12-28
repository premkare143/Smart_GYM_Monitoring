/**
 * Migration: create an initial Open DietRequest for existing members who have
 * an assignedDietitian, no approved/archived DietPlan, and no Open DietRequest.
 * Dry-run by default; pass --apply to execute.
 */
require("dotenv").config({ path: require("path").join(__dirname, "..", "backend", ".env") });
const mongoose = require("mongoose");
const User = require("../backend/models/User");
const DietPlan = require("../backend/models/DietPlan");
const DietRequest = require("../backend/models/DietRequest");

const APPLY = process.argv.includes("--apply");

async function main() {
  await mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/smart_gym");
  const members = await User.find({ role: "member", assignedDietitian: { $ne: null } }).select("_id name userId assignedDietitian");

  let toCreate = 0;
  let created = 0;
  for (const m of members) {
    const hasPlan = await DietPlan.exists({ member: m._id, status: { $in: ["approved", "archived"] } });
    const hasOpen = await DietRequest.exists({ member: m._id, status: "Open" });
    if (!hasPlan && !hasOpen) {
      toCreate++;
      if (APPLY) {
        await DietRequest.create({
          member: m._id,
          dietitian: m.assignedDietitian,
          kind: "initial",
          note: "Initial diet plan request (migration)",
          status: "Open",
        });
        created++;
      }
      console.log(`${APPLY ? "CREATED" : "WOULD CREATE"} initial DietRequest for ${m.name} (${m.userId})`);
    }
  }

  console.log(`Done. Mode=${APPLY ? "APPLY" : "DRY-RUN"} Checked=${members.length} ToCreate=${toCreate} Created=${created}`);
  await mongoose.disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
