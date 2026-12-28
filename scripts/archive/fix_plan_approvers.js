/**
 * Backfill approvedBy / approvedAt fields on older approved WorkoutPlans and DietPlans
 * using trainer / dietitian IDs. Idempotent, dry-run by default; pass --apply to execute.
 */
require("dotenv").config({ path: require("path").join(__dirname, "..", "backend", ".env") });
const mongoose = require("mongoose");
const WorkoutPlan = require("../backend/models/WorkoutPlan");
const DietPlan = require("../backend/models/DietPlan");

const APPLY = process.argv.includes("--apply");

async function main() {
  await mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/smart_gym");

  let wUpdated = 0;
  for (const p of await WorkoutPlan.find({ status: { $in: ["Approved", "approved", "Archived", "archived"] } })) {
    const needsDate = !p.approvedAt;
    if (needsDate) {
      wUpdated++;
      if (APPLY) {
        p.approvedAt = p.reviewedAt || p.updatedAt || p.createdAt;
        await p.save();
      }
    }
  }

  let dUpdated = 0;
  for (const p of await DietPlan.find({ status: { $in: ["approved", "archived"] } })) {
    const needsDate = !p.finalizedAt;
    if (needsDate) {
      dUpdated++;
      if (APPLY) {
        p.finalizedAt = p.updatedAt || p.createdAt;
        await p.save();
      }
    }
  }

  console.log(`Mode=${APPLY ? "APPLY" : "DRY-RUN"} workoutPlansUpdated=${wUpdated} dietPlansUpdated=${dUpdated}`);
  await mongoose.disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
