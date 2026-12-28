/**
 * Deduplicate Pending/Open member requests across ChangeRequest, PlanRequest, and DietRequest.
 * Keeps the oldest Pending/Open request of each type per member and marks extras as Cancelled.
 * Dry-run by default; pass --apply to execute.
 */
require("dotenv").config({ path: require("path").join(__dirname, "..", "backend", ".env") });
const mongoose = require("mongoose");
const ChangeRequest = require("../backend/models/ChangeRequest");
const PlanRequest = require("../backend/models/PlanRequest");
const DietRequest = require("../backend/models/DietRequest");

const APPLY = process.argv.includes("--apply");

async function dedupeModel(Model, name, groupKeyFn, openQuery, cancelField) {
  const docs = await Model.find(openQuery).sort({ createdAt: 1 });
  const seen = new Set();
  let dupCount = 0;

  for (const doc of docs) {
    const key = groupKeyFn(doc);
    if (seen.has(key)) {
      dupCount++;
      if (APPLY) {
        doc[cancelField] = "Cancelled";
        await doc.save();
      }
      console.log(`${APPLY ? "CANCELLED" : "WOULD CANCEL"} duplicate ${name} ${doc._id} (${key})`);
    } else {
      seen.add(key);
    }
  }
  console.log(`${name}: checked=${docs.length}, duplicates=${dupCount}`);
  return dupCount;
}

async function main() {
  await mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/smart_gym");
  const c1 = await dedupeModel(
    ChangeRequest,
    "ChangeRequest",
    (d) => `${d.member}:${d.type}`,
    { status: { $in: ["Pending", "pending"] } },
    "status"
  );
  const c2 = await dedupeModel(
    PlanRequest,
    "PlanRequest",
    (d) => `${d.member}`,
    { status: "Open" },
    "status"
  );
  const c3 = await dedupeModel(
    DietRequest,
    "DietRequest",
    (d) => `${d.member}`,
    { status: "Open" },
    "status"
  );
  console.log(`Done. Mode=${APPLY ? "APPLY" : "DRY-RUN"} TotalDuplicates=${c1 + c2 + c3}`);
  await mongoose.disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
