/**
 * Backfill immutable HandoverRecord snapshots from existing AssignmentHistory entries.
 * Idempotent, dry-run by default; pass --apply to execute.
 */
require("dotenv").config({ path: require("path").join(__dirname, "..", "backend", ".env") });
const mongoose = require("mongoose");
const AssignmentHistory = require("../backend/models/AssignmentHistory");
const HandoverRecord = require("../backend/models/HandoverRecord");
const { createHandoverSnapshot } = require("../backend/helper/handover");

const APPLY = process.argv.includes("--apply");

async function main() {
  await mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/smart_gym");
  const histories = await AssignmentHistory.find({}).sort({ createdAt: 1 });
  let wouldCreate = 0;
  let created = 0;

  for (const h of histories) {
    if (!h.member || !h.person) continue;
    const exists = await HandoverRecord.exists({
      memberId: h.member,
      kind: h.role,
      fromStaffId: h.person,
    });
    if (!exists) {
      wouldCreate++;
      if (APPLY) {
        await createHandoverSnapshot({
          memberId: h.member,
          kind: h.role,
          fromStaffId: h.person,
          toStaffId: h.person,
          reason: h.reason || "Backfilled from AssignmentHistory",
          asOfDate: h.toDate || h.createdAt || new Date(),
        });
        created++;
      }
    }
  }
  console.log(`Mode=${APPLY ? "APPLY" : "DRY-RUN"} histories=${histories.length} wouldCreate=${wouldCreate} created=${created}`);
  await mongoose.disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
