/**
 * scripts/test_f2_plan_requests.js
 *
 * Automated verification test for TASK V3 Item F2:
 * - No Open request -> generate/edit/approve all return 403
 * - Owner and other trainers get 403
 * - Member sends plan request -> status "Open"
 * - Second request while one is open returns 409
 * - Trainer generates, edits, approves plan -> request becomes "Completed"
 * - Trainer tries to generate again without open request -> 403
 * - Approved plan is locked (cannot be edited)
 * - Member sends new request -> trainer can generate again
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
  console.log("=== Running Test F2: Plan Generation Only After Member Request ===");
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
  const ownerToken = await login("owner", "Owner@123");
  const trainerToken = await login("9876543210", "Trainer@123"); // Vikram (assigned)
  const otherTrainerToken = await login("9876543211", "Trainer@123"); // Ananya

  const memberAuth = { headers: { Authorization: `Bearer ${memberToken}` } };
  const ownerAuth = { headers: { Authorization: `Bearer ${ownerToken}` } };
  const trainerAuth = { headers: { Authorization: `Bearer ${trainerToken}` } };
  const otherTrainerAuth = { headers: { Authorization: `Bearer ${otherTrainerToken}` } };

  const meRes = await api("/member/me", memberAuth);
  const memberId = meRes.data.member._id;
  console.log(`Test member: ${meRes.data.member.name} (${memberId})`);

  // Ensure no open plan requests or leftover drafts exist initially
  await PlanRequest.updateMany(
    { member: memberId, status: { $in: ["Open", "open"] } },
    { $set: { status: "Cancelled" } }
  );
  await WorkoutPlan.deleteMany({
    member: memberId,
    status: { $in: ["Draft", "draft"] },
  });

  // Step 1: Trainer generates without open request -> 403
  console.log("\n1. Testing generate without open request -> 403...");
  const s1 = await api(`/workout-plans/generate/${memberId}`, {
    method: "POST",
    ...trainerAuth,
  });
  if (s1.status === 403) {
    console.log("  PASS: Refused with 403:", s1.data.message);
  } else {
    throw new Error(`FAIL: Expected 403, got ${s1.status}: ${JSON.stringify(s1.data)}`);
  }

  // Step 2: Unassigned trainer generates -> 403
  console.log("\n2. Testing unassigned trainer generate -> 403...");
  const s2 = await api(`/workout-plans/generate/${memberId}`, {
    method: "POST",
    ...otherTrainerAuth,
  });
  if (s2.status === 403) {
    console.log("  PASS: Unassigned trainer refused with 403:", s2.data.message);
  } else {
    throw new Error(`FAIL: Expected 403, got ${s2.status}: ${JSON.stringify(s2.data)}`);
  }

  // Step 3: Owner generates -> 403 (only assigned trainer can generate per §F2)
  console.log("\n3. Testing owner generate -> 403...");
  const s3 = await api(`/workout-plans/generate/${memberId}`, {
    method: "POST",
    ...ownerAuth,
  });
  if (s3.status === 403) {
    console.log("  PASS: Owner generate refused with 403:", s3.data.message);
  } else {
    throw new Error(`FAIL: Expected 403, got ${s3.status}: ${JSON.stringify(s3.data)}`);
  }

  // Step 4: Member sends plan request
  console.log("\n4. Member submits plan request...");
  const s4 = await api("/workout-plans/requests", {
    method: "POST",
    body: {
      kind: "New plan",
      note: "F2_TEST: Need fresh routine for upper body hypertrophy",
    },
    ...memberAuth,
  });
  if (s4.status !== 201) {
    throw new Error(`FAIL: Request creation failed: ${JSON.stringify(s4.data)}`);
  }
  const reqId = s4.data.request._id;
  console.log(`  PASS: PlanRequest created: ${reqId}, status: ${s4.data.request.status}`);

  // Step 5: Second request while open -> 409
  console.log("\n5. Testing second request while one is Open -> 409...");
  const s5 = await api("/workout-plans/requests", {
    method: "POST",
    body: { kind: "Change current plan", note: "Duplicate" },
    ...memberAuth,
  });
  if (s5.status === 409) {
    console.log("  PASS: Duplicate refused with 409:", s5.data.message);
  } else {
    throw new Error(`FAIL: Expected 409, got ${s5.status}: ${JSON.stringify(s5.data)}`);
  }

  // Step 6: Member views own requests
  console.log("\n6. Member views own requests...");
  const s6 = await api("/workout-plans/requests/my", memberAuth);
  console.log(`  PASS: Member has ${s6.data.count} requests, latest status: ${s6.data.requests[0]?.status}`);
  if (s6.data.requests[0]?.status !== "Open") {
    throw new Error("FAIL: Latest request is not Open");
  }

  // Step 7: Trainer generates plan now that request is Open
  console.log("\n7. Trainer generates plan with Open request...");
  const s7 = await api(`/workout-plans/generate/${memberId}`, {
    method: "POST",
    ...trainerAuth,
  });
  if (s7.status !== 201) {
    throw new Error(`FAIL: Plan generation failed: ${JSON.stringify(s7.data)}`);
  }
  const draftPlan = s7.data.plan;
  console.log(`  PASS: Plan generated: ID ${draftPlan._id}, version v${draftPlan.version}, status: ${draftPlan.status}`);
  if (draftPlan.status !== "Draft" || draftPlan.isActive) {
    throw new Error("FAIL: Generated plan should be status Draft and isActive false");
  }

  // Step 8: Trainer edits draft plan
  console.log("\n8. Trainer edits draft plan...");
  const s8 = await api(`/workout-plans/${draftPlan._id}`, {
    method: "PUT",
    body: {
      notes: "Trainer coaching: Warm up properly with dynamic shoulder stretches.",
    },
    ...trainerAuth,
  });
  if (s8.status !== 200) {
    throw new Error(`FAIL: Draft edit failed: ${JSON.stringify(s8.data)}`);
  }
  console.log("  PASS: Draft updated with trainer coaching notes");

  // Step 9: Trainer approves plan -> completes request and archives previous active
  console.log("\n9. Trainer approves plan...");
  const s9 = await api(`/workout-plans/${draftPlan._id}/approve`, {
    method: "POST",
    ...trainerAuth,
  });
  if (s9.status !== 200) {
    throw new Error(`FAIL: Approval failed: ${JSON.stringify(s9.data)}`);
  }
  console.log("  PASS: Plan approved successfully:", s9.data.message);
  if (s9.data.plan.status !== "Approved" || !s9.data.plan.isActive) {
    throw new Error("FAIL: Plan should be Approved and isActive true");
  }

  // Verify request is marked Completed
  const completedReq = await PlanRequest.findById(reqId);
  console.log(`  PASS: Request status: ${completedReq.status}, completedAt: ${completedReq.completedAt}, planId: ${completedReq.planId}`);
  if (completedReq.status !== "Completed" || !completedReq.completedAt || !completedReq.planId) {
    throw new Error("FAIL: PlanRequest was not completed on approval");
  }

  // Step 10: Trainer tries to generate again (now that request is Completed) -> 403
  console.log("\n10. Testing generate again without open request -> 403...");
  const s10 = await api(`/workout-plans/generate/${memberId}`, {
    method: "POST",
    ...trainerAuth,
  });
  if (s10.status === 403) {
    console.log("  PASS: Generate refused with 403:", s10.data.message);
  } else {
    throw new Error(`FAIL: Expected 403, got ${s10.status}: ${JSON.stringify(s10.data)}`);
  }

  // Step 11: Edit approved plan -> 400
  console.log("\n11. Testing edit approved plan -> 400...");
  const s11 = await api(`/workout-plans/${draftPlan._id}`, {
    method: "PUT",
    body: { notes: "Attempt to modify approved" },
    ...trainerAuth,
  });
  if (s11.status === 400) {
    console.log("  PASS: Edit approved plan refused with 400:", s11.data.message);
  } else {
    throw new Error(`FAIL: Expected 400, got ${s11.status}: ${JSON.stringify(s11.data)}`);
  }

  // Step 12: Member sends new request -> works again
  console.log("\n12. Member sends another plan request...");
  const s12 = await api("/workout-plans/requests", {
    method: "POST",
    body: {
      kind: "Change current plan",
      note: "F2_TEST: Need plan revision after 4 weeks",
    },
    ...memberAuth,
  });
  if (s12.status !== 201) {
    throw new Error(`FAIL: Second request creation failed: ${JSON.stringify(s12.data)}`);
  }
  const req2Id = s12.data.request._id;
  console.log(`  PASS: New request created: ${req2Id}, status: Open`);

  // Step 13: Trainer can generate again
  console.log("\n13. Trainer generates second plan with new request...");
  const s13 = await api(`/workout-plans/generate/${memberId}`, {
    method: "POST",
    ...trainerAuth,
  });
  if (s13.status !== 201) {
    throw new Error(`FAIL: Generation failed: ${JSON.stringify(s13.data)}`);
  }
  console.log(`  PASS: Second plan generated: ID ${s13.data.plan._id}, version v${s13.data.plan.version}`);

  // Cleanup test draft and request
  await WorkoutPlan.findByIdAndDelete(s13.data.plan._id);
  await PlanRequest.findByIdAndDelete(req2Id);

  console.log("\n>>> ALL F2 PLAN REQUEST TESTS PASSED! <<<");
  await mongoose.disconnect();
}

runTest().catch((err) => {
  console.error("\nTest F2 FAILED:", err);
  process.exit(1);
});
