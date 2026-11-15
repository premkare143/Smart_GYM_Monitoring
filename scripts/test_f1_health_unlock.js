/**
 * scripts/test_f1_health_unlock.js
 *
 * Automated verification test for TASK V3 Item F1:
 * - Locked health record cannot be updated directly (403)
 * - Member sends health request -> Pending
 * - Duplicate request refused (409)
 * - Save refused while pending (403)
 * - Owner approves -> editUnlocked = true (no immediate version creation)
 * - Member saves health values -> new HealthRecord version, request Completed, locked again
 * - Second save refused (403)
 * - Owner rejects another request -> remains locked
 * - Expired request refused (403)
 * - Assigned trainer sees new version, unassigned trainer gets 403
 */

const mongoose = require("../backend/node_modules/mongoose");
require("../backend/models/User");
const ChangeRequest = require("../backend/models/ChangeRequest");
const HealthRecord = require("../backend/models/HealthRecord");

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
  console.log("=== Running Test F1: Health Record Edit Unlock ===");
  await mongoose.connect(MONGO_URI);

  // Helper login
  async function login(mobileOrId, password) {
    const res = await api("/auth/login", {
      method: "POST",
      body: { userId: mobileOrId, password },
    });
    if (res.status !== 200) {
      throw new Error(`Login failed for ${mobileOrId}: ${JSON.stringify(res.data)}`);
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

  // Get member details
  const meRes = await api("/member/me", memberAuth);
  const memberId = meRes.data.member._id;
  console.log(`Test member: ${meRes.data.member.name} (${memberId})`);

  // Clean up any pending or test health requests for this member first
  await ChangeRequest.deleteMany({
    member: memberId,
    type: "health",
    reason: { $regex: /^F1_TEST/ },
  });

  // Step 1: Health record without approved request -> save refused (403)
  console.log("\n1. Testing save refusal when locked...");
  const s1 = await api("/member/health", {
    method: "PUT",
    body: { heightCm: 178, weightKg: 76 },
    ...memberAuth,
  });
  if (s1.status === 403) {
    console.log("  PASS: Save refused with 403:", s1.data.message);
  } else {
    throw new Error(`FAIL: Expected 403, got ${s1.status}: ${JSON.stringify(s1.data)}`);
  }

  // Step 2: Member submits request -> Pending
  console.log("\n2. Member submits health update request...");
  const s2 = await api("/member/health-requests", {
    method: "POST",
    body: {
      reason: "F1_TEST: Doctor advised weight training and lower back rehab",
      areas: "Weight, back injury",
    },
    ...memberAuth,
  });
  if (s2.status !== 201) {
    throw new Error(`FAIL: Request creation failed: ${JSON.stringify(s2.data)}`);
  }
  const crId = s2.data.request._id;
  console.log(`  PASS: Request created with ID ${crId}, status: ${s2.data.request.status}`);

  // Step 3: Duplicate request while pending -> 409
  console.log("\n3. Testing duplicate request refusal...");
  const s3 = await api("/member/health-requests", {
    method: "POST",
    body: { reason: "F1_TEST: Duplicate attempt" },
    ...memberAuth,
  });
  if (s3.status === 409) {
    console.log("  PASS: Duplicate refused with 409:", s3.data.message);
  } else {
    throw new Error(`FAIL: Expected 409, got ${s3.status}: ${JSON.stringify(s3.data)}`);
  }

  // Step 4: Save while pending -> 403
  console.log("\n4. Testing save while request is Pending...");
  const s4 = await api("/member/health", {
    method: "PUT",
    body: { heightCm: 178, weightKg: 76 },
    ...memberAuth,
  });
  if (s4.status === 403) {
    console.log("  PASS: Save while pending refused with 403:", s4.data.message);
  } else {
    throw new Error(`FAIL: Expected 403, got ${s4.status}: ${JSON.stringify(s4.data)}`);
  }

  // Step 5: Owner approves request
  console.log("\n5. Owner reviews and approves request...");
  const s5 = await api(`/owner/health-requests/${crId}`, {
    method: "PUT",
    body: { status: "approved", decisionNote: "Approved for 7 days" },
    ...ownerAuth,
  });
  if (s5.status !== 200 || s5.data.request.editUnlocked !== true) {
    throw new Error(`FAIL: Approval failed: ${JSON.stringify(s5.data)}`);
  }
  console.log("  PASS: Owner approved request:", s5.data.message);

  // Step 6: Member checks health -> editUnlocked == true
  console.log("\n6. Member fetches /api/member/health...");
  const s6 = await api("/member/health", memberAuth);
  console.log(`  PASS: editUnlocked = ${s6.data.editUnlocked}, isExpired = ${s6.data.isExpired}`);
  if (!s6.data.editUnlocked) {
    throw new Error("FAIL: Member should see editUnlocked === true");
  }

  // Step 7: Member tries duplicate request while unlocked -> 409
  console.log("\n7. Member tries another request while edit is unlocked...");
  const s7 = await api("/member/health-requests", {
    method: "POST",
    body: { reason: "F1_TEST: Another attempt while unlocked" },
    ...memberAuth,
  });
  if (s7.status === 409) {
    console.log("  PASS: Refused with 409:", s7.data.message);
  } else {
    throw new Error(`FAIL: Expected 409, got ${s7.status}: ${JSON.stringify(s7.data)}`);
  }

  // Step 8: Member edits and saves health values
  console.log("\n8. Member saves updated health values...");
  const initialVersion = s6.data.currentRecord?.version || 1;
  const s8 = await api("/member/health", {
    method: "PUT",
    body: {
      heightCm: 180,
      weightKg: 74.5,
      bodyFatPct: 15,
      fitnessLevel: "intermediate",
      goal: "muscle_building",
      experienceLevel: "1_to_3_years",
      dietPreference: "non_vegetarian",
      conditions: "None (Medically Fit)",
      injuries: "Lower Back Pain (recovered)",
      allergies: "None",
    },
    ...memberAuth,
  });
  if (s8.status !== 200) {
    throw new Error(`FAIL: Health update failed: ${JSON.stringify(s8.data)}`);
  }
  console.log("  PASS: Health update saved:", s8.data.message);
  const newVer = s8.data.version;
  console.log(`  PASS: New HealthRecord version: v${newVer} (previous was v${initialVersion})`);
  if (newVer !== initialVersion + 1) {
    throw new Error(`FAIL: Expected version ${initialVersion + 1}, got ${newVer}`);
  }

  // Step 9: Verify request is marked Completed
  const updatedCr = await ChangeRequest.findById(crId);
  console.log(`  PASS: Request status: ${updatedCr.status}, consumedAt: ${updatedCr.consumedAt}, resultingVersion: ${updatedCr.resultingHealthVersion}, editUnlocked: ${updatedCr.editUnlocked}`);
  if (updatedCr.status !== "Completed" || !updatedCr.consumedAt || updatedCr.editUnlocked !== false) {
    throw new Error("FAIL: Request was not properly marked Completed and locked");
  }

  // Step 10: Second save refused (403)
  console.log("\n10. Testing second save refused after consumption...");
  const s10 = await api("/member/health", {
    method: "PUT",
    body: { heightCm: 180, weightKg: 75 },
    ...memberAuth,
  });
  if (s10.status === 403) {
    console.log("  PASS: Second save refused with 403:", s10.data.message);
  } else {
    throw new Error(`FAIL: Expected 403, got ${s10.status}: ${JSON.stringify(s10.data)}`);
  }

  // Step 11: Owner rejects a new request
  console.log("\n11. Testing Owner rejection...");
  const s11Req = await api("/member/health-requests", {
    method: "POST",
    body: { reason: "F1_TEST: Second request to test rejection" },
    ...memberAuth,
  });
  const cr2Id = s11Req.data.request._id;
  const s11Owner = await api(`/owner/health-requests/${cr2Id}`, {
    method: "PUT",
    body: { status: "rejected", decisionNote: "Cannot approve at this time" },
    ...ownerAuth,
  });
  if (s11Owner.status !== 200) {
    throw new Error(`FAIL: Rejection call failed: ${JSON.stringify(s11Owner.data)}`);
  }
  const cr2 = await ChangeRequest.findById(cr2Id);
  console.log(`  PASS: Request 2 rejected, status: ${cr2.status}, editUnlocked: ${cr2.editUnlocked}`);

  const s11Save = await api("/member/health", {
    method: "PUT",
    body: { heightCm: 180, weightKg: 75 },
    ...memberAuth,
  });
  if (s11Save.status === 403) {
    console.log("  PASS: Save after rejection refused with 403:", s11Save.data.message);
  } else {
    throw new Error(`FAIL: Expected 403, got ${s11Save.status}: ${JSON.stringify(s11Save.data)}`);
  }

  // Step 12: Expired permission check
  console.log("\n12. Testing expired permission rejection...");
  const expiredCr = await ChangeRequest.create({
    member: memberId,
    type: "health",
    reason: "F1_TEST: Expired test",
    status: "Approved",
    editUnlocked: true,
    unlockExpiresAt: new Date(Date.now() - 1000 * 60), // 1 minute in the past
  });
  const s12 = await api("/member/health", {
    method: "PUT",
    body: { heightCm: 180, weightKg: 75 },
    ...memberAuth,
  });
  if (s12.status === 403) {
    console.log("  PASS: Expired permission save refused with 403:", s12.data.message);
  } else {
    throw new Error(`FAIL: Expected 403, got ${s12.status}: ${JSON.stringify(s12.data)}`);
  }
  await ChangeRequest.findByIdAndDelete(expiredCr._id);

  // Step 13: Assigned trainer views new health version
  console.log("\n13. Testing trainer visibility...");
  const s13 = await api(`/staff/members/${memberId}/health`, trainerAuth);
  if (s13.status !== 200) {
    throw new Error(`FAIL: Assigned trainer view failed: ${JSON.stringify(s13.data)}`);
  }
  console.log(`  PASS: Assigned trainer views current record v${s13.data.currentRecord.version}`);
  if (s13.data.currentRecord.version !== newVer) {
    throw new Error(`FAIL: Assigned trainer saw v${s13.data.currentRecord.version}, expected v${newVer}`);
  }

  // Step 14: Unassigned trainer gets 403
  console.log("\n14. Testing unassigned trainer gets 403...");
  const s14 = await api(`/staff/members/${memberId}/health`, otherTrainerAuth);
  if (s14.status === 403) {
    console.log("  PASS: Unassigned trainer refused with 403:", s14.data.message);
  } else {
    throw new Error(`FAIL: Expected 403, got ${s14.status}: ${JSON.stringify(s14.data)}`);
  }

  // Clean up test change requests
  await ChangeRequest.deleteMany({
    member: memberId,
    type: "health",
    reason: { $regex: /^F1_TEST/ },
  });

  console.log("\n>>> ALL F1 HEALTH UNLOCK TESTS PASSED! <<<");
  await mongoose.disconnect();
}

runTest().catch((err) => {
  console.error("\nTest F1 FAILED:", err);
  process.exit(1);
});
