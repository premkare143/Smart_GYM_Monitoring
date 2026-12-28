/**
 * scripts/migrate_v3.js
 *
 * Migration for V3 (§F1):
 * - Health requests that are already Approved but have no consumedAt and no resulting version:
 *   -> set editUnlocked = true with fresh unlockExpiresAt (7 days), so stuck members get edit access immediately.
 * - Health requests that already produced a HealthRecord version:
 *   -> mark status = "Completed", consumedAt, resultingHealthVersion, editUnlocked = false.
 *
 * Usage:
 *   node scripts/migrate_v3.js         (Dry run)
 *   node scripts/migrate_v3.js --apply (Applies changes)
 */

require("dotenv").config({ path: require("path").resolve(__dirname, "../backend/.env") });
const mongoose = require("../backend/node_modules/mongoose");
require("../backend/models/User");
const ChangeRequest = require("../backend/models/ChangeRequest");
const HealthRecord = require("../backend/models/HealthRecord");

const MONGO_URI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/smart_gym";
const HEALTH_EDIT_WINDOW_DAYS = 7;

async function migrate() {
  const isApply = process.argv.includes("--apply");
  console.log(`=== V3 Migration Script (${isApply ? "APPLY MODE" : "DRY RUN"}) ===`);

  await mongoose.connect(MONGO_URI);
  console.log("Connected to MongoDB:", MONGO_URI);

  const approvedRequests = await ChangeRequest.find({
    type: "health",
    status: { $in: ["approved", "Approved", "completed", "Completed"] },
  }).populate("member", "name surname userId");

  console.log(`Found ${approvedRequests.length} health requests to inspect.`);

  let unlockedCount = 0;
  let completedCount = 0;
  let unchangedCount = 0;

  for (const cr of approvedRequests) {
    const existingRecord = await HealthRecord.findOne({ requestId: cr._id });

    if (existingRecord) {
      // Already produced a version -> mark Completed
      const needsUpdate =
        cr.status !== "Completed" ||
        !cr.consumedAt ||
        cr.resultingHealthVersion !== existingRecord.version ||
        cr.editUnlocked;

      if (needsUpdate) {
        console.log(`[COMPLETED] Request ${cr._id} for ${cr.member?.userId || "unknown"} -> produced v${existingRecord.version}`);
        if (isApply) {
          cr.status = "Completed";
          cr.consumedAt = cr.consumedAt || existingRecord.createdAt || new Date();
          cr.resultingHealthVersion = existingRecord.version;
          cr.editUnlocked = false;
          await cr.save();
        }
        completedCount++;
      } else {
        unchangedCount++;
      }
    } else {
      // No resulting record -> stuck member! Unlock permission
      const needsUnlock = !cr.consumedAt && (!cr.editUnlocked || !cr.unlockExpiresAt);
      if (needsUnlock) {
        console.log(`[UNLOCK] Request ${cr._id} for ${cr.member?.userId || "unknown"} -> unlocking 7-day edit window`);
        if (isApply) {
          cr.status = "Approved";
          cr.editUnlocked = true;
          cr.unlockExpiresAt = new Date(Date.now() + HEALTH_EDIT_WINDOW_DAYS * 24 * 60 * 60 * 1000);
          await cr.save();
        }
        unlockedCount++;
      } else {
        unchangedCount++;
      }
    }
  }

  console.log("\n=== Migration Summary ===");
  console.log(`Total inspected:      ${approvedRequests.length}`);
  console.log(`Unlocked for editing: ${unlockedCount}`);
  console.log(`Marked Completed:     ${completedCount}`);
  console.log(`Unchanged:            ${unchangedCount}`);

  if (!isApply) {
    console.log("\nDry run complete. No changes written. Pass --apply to execute.");
  } else {
    console.log("\nMigration successfully applied!");
  }

  await mongoose.disconnect();
}

migrate().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});
