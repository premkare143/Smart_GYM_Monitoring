/**
 * Idempotent migration script: enables autoProgression = true for all members
 * with an active Approved workout plan. Creates NO ProgressionEvent records.
 * Usage:
 *   node scripts/migrate_progression.js          (dry run)
 *   node scripts/migrate_progression.js --apply  (write changes)
 */
const path = require("path");
require(path.join(__dirname, "..", "backend", "node_modules", "dotenv")).config({
  path: path.join(__dirname, "..", "backend", ".env"),
});
const mongoose = require(path.join(__dirname, "..", "backend", "node_modules", "mongoose"));
const WorkoutPlan = require(path.join(__dirname, "..", "backend", "models", "WorkoutPlan"));
const ProgressionSettings = require(path.join(__dirname, "..", "backend", "models", "ProgressionSettings"));

const APPLY = process.argv.includes("--apply");

(async () => {
  await mongoose.connect(process.env.MONGO_URI || "mongodb://127.0.0.1:27017/smart_gym");
  const activePlans = await WorkoutPlan.find({
    status: { $in: ["Approved", "approved"] },
    isActive: true,
  }).select("member");

  const memberIds = Array.from(new Set(activePlans.map((p) => String(p.member))));
  let created = 0;
  let alreadySet = 0;

  for (const id of memberIds) {
    const existing = await ProgressionSettings.findOne({ memberId: id });
    if (existing) {
      alreadySet++;
      continue;
    }
    if (APPLY) {
      await ProgressionSettings.create({ memberId: id, autoProgression: true });
    }
    created++;
  }

  console.log(
    JSON.stringify({
      mode: APPLY ? "APPLY" : "DRY_RUN",
      membersWithActivePlan: memberIds.length,
      alreadyConfigured: alreadySet,
      toCreateOrCreated: created,
    })
  );
  await mongoose.disconnect();
})();
