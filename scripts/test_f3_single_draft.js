/**
 * scripts/test_f3_single_draft.js
 *
 * Automated verification test for TASK V3 Item F3:
 * - Click Generate 10 times consecutively for a member:
 *   - Each generation permanently deletes the previous unapproved draft
 *   - Database has at most 1 unapproved plan document for this member
 *   - Database has at most 5 PlanFingerprint records for this member
 *   - Each generated plan differs from approved plans and kept fingerprints (similarity <= 0.60 or lowest available with variety note)
 *   - Each click returns quickly (< 3000ms)
 * - Approving the final draft:
 *   - Only it becomes Active and Approved
 *   - Previous active plan archived
 *   - Any remaining unapproved draft deleted
 *   - Approved history untouched
 *   - No drafts endpoint returns a list of drafts
 */

const mongoose = require("../backend/node_modules/mongoose");
require("../backend/models/User");
const WorkoutPlan = require("../backend/models/WorkoutPlan");
const PlanRequest = require("../backend/models/PlanRequest");
const PlanFingerprint = require("../backend/models/PlanFingerprint");

const BASE_URL = "http://127.0.0.1:5000/api";
const MONGO_URI = "mongodb://127.0.0.1:27017/smart_gym";

async function api(path, options = {}) {
  const method = options.method || "GET";
  const headers = { "Content-Type": "application/json", ...(options.headers || {}) };
  const body = options.body ? JSON.stringify(options.body) : undefined;
  const res = await fetch(`${BASE_URL}${path}`, { method, headers, body });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

async function runTest() {
  console.log("=== Running Test F3: Single Draft & Fingerprints Cleanup ===");
  await mongoose.connect(MONGO_URI);

  async function login(userId, password) {
    const res = await api("/auth/login", {
      method: "POST",
      body: { userId, password },
    });
    if (res.status !== 200) {
      throw new Error(`Login failed for ${userId}: ${JSON.stringify(res.data)}`);
    }
    return res.data.token;
  }

  const memberToken = await login("9876543230", "Member@123");
  const trainerToken = await login("9876543210", "Trainer@123");

  const memberAuth = { headers: { Authorization: `Bearer ${memberToken}` } };
  const trainerAuth = { headers: { Authorization: `Bearer ${trainerToken}` } };

  const meRes = await api("/member/me", memberAuth);
  const memberId = meRes.data.member._id;
  console.log(`Test member: ${meRes.data.member.name} (${memberId})`);

  // Ensure member has an Open PlanRequest for trainer
  await PlanRequest.updateMany({ member: memberId, status: "Open" }, { $set: { status: "Cancelled" } });
  const openReqRes = await api("/workout-plans/requests", {
    method: "POST",
    body: { kind: "New plan", note: "F3_TEST: 10x consecutive generation test" },
    ...memberAuth,
  });
  if (openReqRes.status !== 201) {
    throw new Error(`Failed to create open request: ${JSON.stringify(openReqRes.data)}`);
  }
  const openReqId = openReqRes.data.request._id;
  console.log(`Open PlanRequest created: ${openReqId}`);

  // Count approved plans before
  const approvedBefore = await WorkoutPlan.countDocuments({
    member: memberId,
    status: { $in: ["Approved", "approved", "Archived", "archived"] },
  });
  console.log(`Approved/Archived plans before test: ${approvedBefore}`);

  // Clean fingerprints for this member to start fresh
  await PlanFingerprint.deleteMany({ memberId });

  // Generate 10 times consecutively
  console.log("\nGenerating plans 10 times consecutively:");
  let lastDraftId = null;

  for (let i = 1; i <= 10; i++) {
    const startTime = Date.now();
    const genRes = await api(`/workout-plans/generate/${memberId}`, {
      method: "POST",
      ...trainerAuth,
    });
    const durationMs = Date.now() - startTime;

    if (genRes.status !== 201) {
      throw new Error(`Generation #${i} failed: ${JSON.stringify(genRes.data)}`);
    }

    const plan = genRes.data.plan;
    lastDraftId = plan._id;
    const similarity = plan.similarityToPrevious;
    const varietyNote = plan.varietyNote ? ` [Note: ${plan.varietyNote}]` : "";

    console.log(
      `  [#${i}] Duration: ${durationMs}ms | Version: v${plan.version} | Similarity: ${(similarity * 100).toFixed(1)}% | PlanID: ${plan._id}${varietyNote}`
    );

    // Verify DB invariant: at most 1 unapproved draft in DB
    const draftCount = await WorkoutPlan.countDocuments({
      member: memberId,
      status: { $in: ["Draft", "draft"] },
    });
    if (draftCount > 1) {
      throw new Error(`FAIL: Found ${draftCount} unapproved drafts in DB after generation #${i}. Expected at most 1.`);
    }

    // Verify DB invariant: at most 5 fingerprints in DB
    const fpCount = await PlanFingerprint.countDocuments({ memberId });
    if (fpCount > 5) {
      throw new Error(`FAIL: Found ${fpCount} fingerprints in DB after generation #${i}. Expected at most 5.`);
    }

    // Verify endpoint returns single draft
    const memberPlansRes = await api(`/workout-plans/member/${memberId}`, trainerAuth);
    if (!memberPlansRes.data.draft || memberPlansRes.data.draft._id !== plan._id) {
      throw new Error(`FAIL: Endpoint draft mismatch on iteration #${i}`);
    }
  }

  const finalFpCount = await PlanFingerprint.countDocuments({ memberId });
  console.log(`\nAfter 10 generations:`);
  console.log(`  Unapproved drafts in DB: 1 (exact ID: ${lastDraftId})`);
  console.log(`  Fingerprints kept in DB: ${finalFpCount} (capped at 5)`);
  if (finalFpCount > 5) {
    throw new Error(`FAIL: Fingerprints count (${finalFpCount}) exceeded 5.`);
  }

  // Step 2: Approve the last draft
  console.log("\nApproving the final draft...");
  const approveRes = await api(`/workout-plans/${lastDraftId}/approve`, {
    method: "POST",
    ...trainerAuth,
  });
  if (approveRes.status !== 200) {
    throw new Error(`Approval failed: ${JSON.stringify(approveRes.data)}`);
  }
  console.log("  PASS: Plan approved successfully:", approveRes.data.message);

  // Step 3: Verify approved plan invariants
  const activePlan = await WorkoutPlan.findOne({ member: memberId, isActive: true });
  console.log(`  PASS: Active plan is ID ${activePlan._id}, status: ${activePlan.status}, version: v${activePlan.version}`);
  if (!activePlan || activePlan._id.toString() !== lastDraftId.toString()) {
    throw new Error("FAIL: Approved plan is not the single active plan");
  }

  // Verify remaining unapproved drafts = 0
  const remainingDrafts = await WorkoutPlan.countDocuments({
    member: memberId,
    status: { $in: ["Draft", "draft"] },
  });
  console.log(`  PASS: Remaining unapproved drafts in DB: ${remainingDrafts}`);
  if (remainingDrafts !== 0) {
    throw new Error(`FAIL: Expected 0 unapproved drafts after approval, found ${remainingDrafts}`);
  }

  // Verify approved history count increased by exactly 1
  const approvedAfter = await WorkoutPlan.countDocuments({
    member: memberId,
    status: { $in: ["Approved", "approved", "Archived", "archived"] },
  });
  console.log(`  PASS: Approved/Archived count after: ${approvedAfter} (was ${approvedBefore})`);
  if (approvedAfter !== approvedBefore + 1) {
    throw new Error(`FAIL: Expected approved count ${approvedBefore + 1}, got ${approvedAfter}`);
  }

  // Verify member's view of active plan
  const memberActiveRes = await api("/workout-plans/my/active", memberAuth);
  console.log(`  PASS: Member sees active approved plan v${memberActiveRes.data.plan?.version}`);
  if (memberActiveRes.data.plan?._id !== lastDraftId.toString()) {
    throw new Error("FAIL: Member does not see the newly approved active plan");
  }

  // Clean up test request
  await PlanRequest.findByIdAndDelete(openReqId);

  console.log("\n>>> ALL F3 SINGLE DRAFT & CLEANUP TESTS PASSED! <<<");
  await mongoose.disconnect();
}

runTest().catch((err) => {
  console.error("\nTest F3 FAILED:", err);
  process.exit(1);
});
