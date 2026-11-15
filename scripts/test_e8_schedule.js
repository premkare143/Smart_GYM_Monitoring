const assert = require("assert");

const BASE = "http://127.0.0.1:5000/api";

async function run() {
  console.log("=== Testing E8: Approved Plan in Schedule & Non-Caching ===");

  // 1. Login as Trainer Vikram
  const tRes = await fetch(`${BASE}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ userId: "9876543210", password: "Trainer@123" }),
  });
  const tData = await tRes.json();
  assert(tData.token, "Trainer login failed");
  const trainerToken = tData.token;

  // 2. Login as Member Arjun
  const mRes = await fetch(`${BASE}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ userId: "9876543230", password: "Member@123" }),
  });
  const mData = await mRes.json();
  assert(mData.token, "Member login failed");
  const memberToken = mData.token;
  const memberId = mData.user._id;

  // 3. Trainer generates Draft Plan A
  const genRes1 = await fetch(`${BASE}/workout-plans/generate/${memberId}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${trainerToken}` },
  });
  const planA = (await genRes1.json()).plan;
  assert(planA && planA._id, "Plan A generation failed");
  console.log(`✓ Draft Plan A generated: v${planA.version} (${planA._id})`);

  // 4. Trainer approves Plan A
  const appRes1 = await fetch(`${BASE}/workout-plans/${planA._id}/approve`, {
    method: "POST",
    headers: { Authorization: `Bearer ${trainerToken}` },
  });
  const appA = (await appRes1.json()).plan;
  assert.strictEqual(appA.status, "Approved", "Plan A status not Approved");
  assert.strictEqual(appA.isActive, true, "Plan A isActive not true");
  console.log(`✓ Plan A approved: status=${appA.status}, isActive=${appA.isActive}`);

  // 5. Member checks active plan
  const activeRes1 = await fetch(`${BASE}/member/plans/active`, {
    headers: { Authorization: `Bearer ${memberToken}` },
  });
  const activePlanA = (await activeRes1.json()).plan;
  assert(activePlanA, "Active plan should not be null");
  assert.strictEqual(activePlanA._id, planA._id, "Active plan ID mismatch");
  console.log(`✓ Member active plan endpoint returned Plan A (${activePlanA._id})`);

  // 6. Member checks today's workout
  const todayRes1 = await fetch(`${BASE}/member/today`, {
    headers: { Authorization: `Bearer ${memberToken}` },
  });
  const todayA = await todayRes1.json();
  assert.strictEqual(todayA.planId, planA._id, "Today's workout planId mismatch");
  console.log(`✓ Member today's workout returned Plan A: ${todayA.day} - ${todayA.focus}`);

  // 7. Member checks weekly routine via recommendation endpoint
  const recRes1 = await fetch(`${BASE}/recommendations/member/my-suggestions`, {
    headers: { Authorization: `Bearer ${memberToken}` },
  });
  const recA = await recRes1.json();
  assert.strictEqual(recA.available, true, "Recommendation should be available");
  assert.strictEqual(recA.suggestion.planId, planA._id, "Recommendation suggestion planId mismatch");
  assert(Array.isArray(recA.suggestion.weeklyPlan), "weeklyPlan should be an array");
  console.log(`✓ Member weekly routine endpoint returned Plan A with ${recA.suggestion.weeklyPlan.length} days`);

  // 8. Trainer generates Draft Plan B
  const genRes2 = await fetch(`${BASE}/workout-plans/generate/${memberId}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${trainerToken}` },
  });
  const planB = (await genRes2.json()).plan;
  assert(planB && planB._id, "Plan B generation failed");
  console.log(`✓ Draft Plan B generated: v${planB.version} (${planB._id})`);

  // 9. Trainer approves Plan B
  const appRes2 = await fetch(`${BASE}/workout-plans/${planB._id}/approve`, {
    method: "POST",
    headers: { Authorization: `Bearer ${trainerToken}` },
  });
  const appB = (await appRes2.json()).plan;
  assert.strictEqual(appB.status, "Approved");
  assert.strictEqual(appB.isActive, true);
  console.log(`✓ Plan B approved: status=${appB.status}, isActive=${appB.isActive}`);

  // 10. Verify Plan A is now Archived and isActive=false
  const activeRes2 = await fetch(`${BASE}/member/plans/active`, {
    headers: { Authorization: `Bearer ${memberToken}` },
  });
  const activePlanB = (await activeRes2.json()).plan;
  assert.strictEqual(activePlanB._id, planB._id, "Active plan should now be Plan B");

  const histRes = await fetch(`${BASE}/member/plans/history`, {
    headers: { Authorization: `Bearer ${memberToken}` },
  });
  const history = (await histRes.json()).plans;
  const oldPlanA = history.find((p) => p._id === planA._id);
  assert(oldPlanA, "Old Plan A must be in history");
  assert.strictEqual(oldPlanA.status, "Archived", "Old Plan A must be Archived");
  assert.strictEqual(oldPlanA.isActive, false, "Old Plan A isActive must be false");
  console.log(`✓ Plan A properly moved to history as Archived (isActive=false)`);
  console.log(`✓ Exactly one active plan exists: Plan B (${activePlanB._id})`);

  console.log("=== ALL E8 TESTS PASSED SUCCESSFULLY! ===");
}

run().catch((e) => {
  console.error("FAIL:", e);
  process.exit(1);
});

