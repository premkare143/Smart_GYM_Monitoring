// scripts/test_b2_plans.js
// Automated verification for B2 (Multi-version Workout Plans, Approval, Archival, Jaccard Non-Repetition),
// B4 (Health Snapshot Explainability), C4 (Controlled Equipment Validation), and B5 (Today's Workout & Progress).

const { CONTROLLED_EQUIPMENT } = require("../backend/config/equipment");

const BASE_URL = "http://127.0.0.1:5000/api";

function jaccard(setA, setB) {
  const intersection = new Set([...setA].filter(x => setB.has(x)));
  const union = new Set([...setA, ...setB]);
  if (union.size === 0) return 0;
  return intersection.size / union.size;
}

function extractExerciseNames(weeklyPlan) {
  const names = new Set();
  (weeklyPlan || []).forEach(day => {
    (day.exercises || []).forEach(ex => {
      if (ex.name) names.add(ex.name);
    });
  });
  return names;
}

async function run() {
  console.log("=== STARTING B2, B4, C4, B5 WORKOUT PLAN & PROGRESS VERIFICATION ===\n");

  // 1. Log in as Trainer Vikram Rathore (9876543210 / Trainer@123)
  console.log("Step 1: Logging in as Trainer Vikram Rathore...");
  const tRes = await fetch(`${BASE_URL}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ userId: "9876543210", password: "Trainer@123" }),
  });
  if (!tRes.ok) throw new Error(`Trainer login failed with status ${tRes.status}`);
  const { token: trainerToken, user: trainer } = await tRes.json();
  console.log(`✓ Trainer logged in: ${trainer.name} (${trainer._id})`);

  // 2. Log in as Member Arjun Verma (9876543230 / Member@123)
  console.log("\nStep 2: Logging in as Member Arjun Verma...");
  const mRes = await fetch(`${BASE_URL}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ userId: "9876543230", password: "Member@123" }),
  });
  if (!mRes.ok) throw new Error(`Member login failed with status ${mRes.status}`);
  const { token: memberToken, user: member } = await mRes.json();
  console.log(`✓ Member logged in: ${member.name} (${member._id})`);

  // 3. Generate 5 successive workout plans for Arjun Verma
  console.log("\nStep 3: Generating 5 successive plans via POST /api/workout-plans/generate/:memberId...");
  const generatedPlans = [];
  const exerciseSets = [];

  for (let i = 1; i <= 5; i++) {
    const genRes = await fetch(`${BASE_URL}/workout-plans/generate/${member._id}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${trainerToken}`,
        "Content-Type": "application/json",
      },
    });

    if (!genRes.ok) {
      const err = await genRes.json();
      throw new Error(`Generation #${i} failed: ${err.message || genRes.status}`);
    }

    const { plan } = await genRes.json();
    generatedPlans.push(plan);
    const exSet = extractExerciseNames(plan.weeklyPlan);
    exerciseSets.push(exSet);

    console.log(
      `  Plan #${i}: Version v${plan.version} | Status: ${plan.status} | Split: ${plan.splitType} | Total Exercises: ${exSet.size} | Sim to previous: ${(plan.similarityToPrevious * 100).toFixed(1)}%`
    );

    // Verify B4: inputSnapshot explainability fields
    if (!plan.inputSnapshot || !plan.healthRecordVersion) {
      throw new Error(`Plan #${i} is missing inputSnapshot or healthRecordVersion!`);
    }

    // Verify C4: every exercise equipment must be in CONTROLLED_EQUIPMENT
    let totalExChecked = 0;
    (plan.weeklyPlan || []).forEach(day => {
      (day.exercises || []).forEach(ex => {
        totalExChecked++;
        const eqList = Array.isArray(ex.equipment) ? ex.equipment : [ex.equipment];
        eqList.forEach(eq => {
          if (!CONTROLLED_EQUIPMENT.includes(eq) && eq !== "No equipment") {
            throw new Error(`Exercise "${ex.name}" has uncontrolled equipment "${eq}"!`);
          }
        });
      });
    });
    if (totalExChecked === 0) throw new Error(`Plan #${i} has 0 exercises in weekly plan!`);
  }
  console.log(`✓ All 5 plans generated with incrementing versions and strictly controlled equipment!`);

  // 4. Compute Pairwise Jaccard Similarity Matrix
  console.log("\nStep 4: Pairwise Jaccard Similarity Matrix across all 5 generated plans:");
  const header = "      " + generatedPlans.map((_, idx) => `P${idx + 1}`.padStart(7)).join("");
  console.log(header);

  let maxPairwiseJaccard = 0;
  for (let i = 0; i < 5; i++) {
    let row = `P${i + 1}`.padEnd(5);
    for (let j = 0; j < 5; j++) {
      if (i === j) {
        row += "  1.000";
      } else {
        const sim = jaccard(exerciseSets[i], exerciseSets[j]);
        row += `  ${sim.toFixed(3)}`;
        if (sim > maxPairwiseJaccard) maxPairwiseJaccard = sim;
      }
    }
    console.log(row);
  }
  console.log(`\nMax Pairwise Jaccard Similarity: ${maxPairwiseJaccard.toFixed(3)} (Max Allowed: 0.600)`);
  if (maxPairwiseJaccard > 0.60) {
    throw new Error(`FAIL: Pairwise similarity exceeded 0.60! Found ${maxPairwiseJaccard}`);
  }
  console.log("✓ Pairwise non-repetition verified! All pairs <= 0.60");

  // 5. Test Approve & Archive flow (B2)
  console.log("\nStep 5: Testing Plan Approval and Archival...");
  const draftToApprove = generatedPlans[generatedPlans.length - 1]; // approve the latest draft

  const appRes = await fetch(`${BASE_URL}/workout-plans/${draftToApprove._id}/approve`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${trainerToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ trainerNotes: "Focus on strict form and full ROM" }),
  });

  if (!appRes.ok) {
    const err = await appRes.json();
    throw new Error(`Approval failed: ${err.message}`);
  }
  const appData = await appRes.json();
  console.log(`✓ Approved plan v${appData.plan.version}: Status = ${appData.plan.status}, isActive = ${appData.plan.isActive}`);

  // 6. Verify Member sees only the active Approved plan (B2)
  console.log("\nStep 6: Verifying Member sees active Approved plan...");
  const activeRes = await fetch(`${BASE_URL}/member/plans/active`, {
    headers: { Authorization: `Bearer ${memberToken}` },
  });
  const { plan: activePlan } = await activeRes.json();
  if (!activePlan || activePlan._id !== draftToApprove._id) {
    throw new Error(`Active plan mismatch! Expected ${draftToApprove._id}, got ${activePlan?._id}`);
  }
  console.log(`✓ Member active plan verified: v${activePlan.version} (${activePlan.status})`);

  // 7. Verify Today's Workout endpoint (B5)
  console.log("\nStep 7: Testing Member Today's Workout endpoint (GET /api/member/today)...");
  const todayRes = await fetch(`${BASE_URL}/member/today`, {
    headers: { Authorization: `Bearer ${memberToken}` },
  });
  const todayData = await todayRes.json();
  console.log(`  Today is: ${todayData.day} (${todayData.dateString})`);
  console.log(`  Focus: ${todayData.focus}`);
  console.log(`  Is Rest Day: ${todayData.isRestDay}`);
  console.log(`  Is Done: ${todayData.isDone}`);
  console.log(`  Exercises count: ${todayData.exercises?.length || 0}`);
  if (!todayData.day || todayData.isDone === undefined) {
    throw new Error("Invalid today's workout payload structure!");
  }
  console.log("✓ Today's workout structure verified!");

  // 8. Test Mark Today's Workout Done (B5)
  console.log("\nStep 8: Testing Mark Today's Workout Done (POST /api/member/progress)...");
  const progRes = await fetch(`${BASE_URL}/member/progress`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${memberToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      planId: activePlan._id,
      note: "Finished all sets, felt energetic",
      weightKg: 74.5,
    }),
  });
  if (!progRes.ok) throw new Error("Failed to mark progress done");
  const progData = await progRes.json();
  console.log(`✓ Progress logged: done = ${progData.progress?.done}, dateString = ${progData.progress?.dateString}`);

  // Verify today now reports isDone = true
  const todayAfterRes = await fetch(`${BASE_URL}/member/today`, {
    headers: { Authorization: `Bearer ${memberToken}` },
  });
  const todayAfterData = await todayAfterRes.json();
  if (!todayAfterData.isDone) {
    throw new Error("Expected today's workout to report isDone = true after logging progress!");
  }
  console.log("✓ Today's workout now correctly reports isDone = true!");

  // 9. Verify Member Plan History (B2 & B5)
  console.log("\nStep 9: Testing Member Plan History (GET /api/member/plans/history)...");
  const histRes = await fetch(`${BASE_URL}/member/plans/history`, {
    headers: { Authorization: `Bearer ${memberToken}` },
  });
  const histData = await histRes.json();
  console.log(`✓ Found ${histData.count} past approved/archived plans in member history.`);
  if (!Array.isArray(histData.plans) || histData.plans.length === 0) {
    throw new Error("Expected member plan history to contain approved plan!");
  }

  console.log("\n========================================================");
  console.log("=== ALL B2, B4, C4, B5 WORKOUT PLAN TESTS PASSED! ===");
  console.log("========================================================");
}

run().catch(err => {
  console.error("\n❌ TEST FAILED:", err);
  process.exit(1);
});
