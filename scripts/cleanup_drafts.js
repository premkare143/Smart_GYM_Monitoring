/**
 * scripts/cleanup_drafts.js
 *
 * One-time cleanup for TASK V3 Item F3:
 * - For every member:
 *   - Check if member has an Open PlanRequest.
 *   - If open request exists: keep the single newest unapproved draft.
 *   - If no open request exists: convert all unapproved drafts.
 *   - Convert the discarded / excess unapproved drafts into at most 5 PlanFingerprint records.
 *   - Permanently delete discarded and excess unapproved drafts.
 *   - NEVER touch Approved or Archived plans.
 *   - Print per-member counts before and after.
 *
 * Usage:
 *   node scripts/cleanup_drafts.js         (Dry run)
 *   node scripts/cleanup_drafts.js --apply (Executes cleanup)
 */

require("dotenv").config({ path: require("path").resolve(__dirname, "../backend/.env") });
const mongoose = require("../backend/node_modules/mongoose");
require("../backend/models/User");
const WorkoutPlan = require("../backend/models/WorkoutPlan");
const PlanRequest = require("../backend/models/PlanRequest");
const PlanFingerprint = require("../backend/models/PlanFingerprint");

const MONGO_URI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/smart_gym";

async function cleanup() {
  const isApply = process.argv.includes("--apply");
  console.log(`=== Workout Plan Drafts Cleanup (${isApply ? "APPLY MODE" : "DRY RUN"}) ===`);

  await mongoose.connect(MONGO_URI);
  console.log("Connected to MongoDB:", MONGO_URI);

  const distinctMemberIds = await WorkoutPlan.distinct("member");
  console.log(`Found ${distinctMemberIds.length} members with workout plans.\n`);

  let totalDeleted = 0;
  let totalFingerprintsCreated = 0;
  let totalKeptDrafts = 0;

  for (const memberId of distinctMemberIds) {
    const approvedCount = await WorkoutPlan.countDocuments({
      member: memberId,
      status: { $in: ["Approved", "approved", "Archived", "archived"] },
    });

    const unapprovedPlans = await WorkoutPlan.find({
      member: memberId,
      status: { $in: ["Draft", "draft", "Discarded", "discarded"] },
    }).sort({ createdAt: -1 });

    if (unapprovedPlans.length === 0) {
      continue;
    }

    const openRequest = await PlanRequest.findOne({
      member: memberId,
      status: "Open",
    });

    let draftToKeep = null;
    let draftsToProcess = [];

    if (openRequest && unapprovedPlans.length > 0) {
      draftToKeep = unapprovedPlans[0];
      draftsToProcess = unapprovedPlans.slice(1);
    } else {
      draftsToProcess = unapprovedPlans;
    }

    // Extract exercise IDs from drafts to process (up to 5 fingerprints)
    const fingerprintsToStore = [];
    for (const dp of draftsToProcess) {
      const exIds = new Set();
      for (const day of dp.weeklyPlan || []) {
        for (const ex of day.exercises || []) {
          const eid = ex.exerciseId || ex.name;
          if (eid) exIds.add(String(eid));
        }
      }
      if (exIds.size > 0) {
        fingerprintsToStore.push({
          memberId,
          exerciseIds: Array.from(exIds),
          createdAt: dp.createdAt || new Date(),
        });
      }
    }

    // Keep at most 5 newest fingerprints
    const finalFingerprints = fingerprintsToStore.slice(0, 5);

    console.log(`Member ${memberId}:`);
    console.log(`  Approved/Archived (untouched): ${approvedCount}`);
    console.log(`  Unapproved before:             ${unapprovedPlans.length}`);
    console.log(`  Has Open Request:              ${Boolean(openRequest)}`);
    console.log(`  Draft kept:                    ${draftToKeep ? `v${draftToKeep.version} (${draftToKeep._id})` : "none"}`);
    console.log(`  Drafts to delete:              ${draftsToProcess.length}`);
    console.log(`  Fingerprints to save:          ${finalFingerprints.length}`);

    if (isApply) {
      if (finalFingerprints.length > 0) {
        await PlanFingerprint.insertMany(finalFingerprints);
      }
      const idsToDelete = draftsToProcess.map((d) => d._id);
      if (idsToDelete.length > 0) {
        await WorkoutPlan.deleteMany({ _id: { $in: idsToDelete } });
      }
    }

    totalDeleted += draftsToProcess.length;
    totalFingerprintsCreated += finalFingerprints.length;
    if (draftToKeep) totalKeptDrafts++;
  }

  console.log("\n=== Cleanup Summary ===");
  console.log(`Total drafts deleted:        ${totalDeleted}`);
  console.log(`Total fingerprints created:  ${totalFingerprintsCreated}`);
  console.log(`Total active drafts kept:    ${totalKeptDrafts}`);

  if (!isApply) {
    console.log("\nDry run completed. Pass --apply to execute cleanup.");
  } else {
    console.log("\nCleanup successfully executed!");
  }

  await mongoose.disconnect();
}

cleanup().catch((err) => {
  console.error("Cleanup failed:", err);
  process.exit(1);
});
