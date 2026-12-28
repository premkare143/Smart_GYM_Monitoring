/**
 * Mark stuck Open PlanRequests/DietRequests/SupplementRequests whose plan/suggestion
 * is already approved, or approved ChangeRequests whose edit window expired.
 * Dry-run by default; pass --apply to execute.
 */
require("dotenv").config({ path: require("path").join(__dirname, "..", "backend", ".env") });
const mongoose = require("mongoose");
const PlanRequest = require("../backend/models/PlanRequest");
const WorkoutPlan = require("../backend/models/WorkoutPlan");
const DietRequest = require("../backend/models/DietRequest");
const DietPlan = require("../backend/models/DietPlan");
const SupplementRequest = require("../backend/models/SupplementRequest");
const SupplementSuggestion = require("../backend/models/SupplementSuggestion");
const ChangeRequest = require("../backend/models/ChangeRequest");

const APPLY = process.argv.includes("--apply");

async function main() {
  await mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/smart_gym");

  let fixedPlans = 0;
  let fixedDiets = 0;
  let fixedSups = 0;
  let expiredChanges = 0;

  // 1. PlanRequest Open but WorkoutPlan approved after request created
  for (const r of await PlanRequest.find({ status: "Open" })) {
    const wp = await WorkoutPlan.findOne({
      member: r.member,
      status: { $in: ["Approved", "approved"] },
      createdAt: { $gte: r.createdAt },
    });
    if (wp) {
      fixedPlans++;
      if (APPLY) {
        r.status = "Completed";
        r.completedAt = wp.approvedAt || new Date();
        await r.save();
      }
    }
  }

  // 2. DietRequest Open but DietPlan approved after request created
  for (const r of await DietRequest.find({ status: "Open" })) {
    const dp = await DietPlan.findOne({
      member: r.member,
      status: "approved",
      createdAt: { $gte: r.createdAt },
    });
    if (dp) {
      fixedDiets++;
      if (APPLY) {
        r.status = "Completed";
        r.completedAt = dp.finalizedAt || new Date();
        r.resultingDietPlanId = dp._id;
        await r.save();
      }
    }
  }

  // 3. SupplementRequest Open but SupplementSuggestion approved for that request
  for (const r of await SupplementRequest.find({ status: "Open" })) {
    const sug = await SupplementSuggestion.findOne({ requestId: r._id, status: "Approved" });
    if (sug) {
      fixedSups++;
      if (APPLY) {
        r.status = "Completed";
        r.completedAt = sug.approvedAt || new Date();
        r.supplementSuggestionId = sug._id;
        await r.save();
      }
    }
  }

  // 4. Approved ChangeRequests whose unlock window has expired
  const now = new Date();
  for (const cr of await ChangeRequest.find({
    status: { $in: ["Approved", "approved"] },
    editUnlocked: true,
    consumedAt: null,
    unlockExpiresAt: { $lt: now },
  })) {
    expiredChanges++;
    if (APPLY) {
      cr.status = "Expired";
      cr.editUnlocked = false;
      await cr.save();
    }
  }

  console.log(`Mode=${APPLY ? "APPLY" : "DRY-RUN"} fixedPlanRequests=${fixedPlans} fixedDietRequests=${fixedDiets} fixedSupplementRequests=${fixedSups} expiredChangeRequests=${expiredChanges}`);
  await mongoose.disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
