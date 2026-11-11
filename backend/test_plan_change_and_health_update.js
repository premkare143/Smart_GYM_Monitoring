require("dotenv").config();
if (!process.env.JWT_SECRET) process.env.JWT_SECRET = "smart_gym_secret_key_123456789";
const mongoose = require("mongoose");
const connectDB = require("./database");
const User = require("./models/User");
const WorkoutSuggestion = require("./models/WorkoutSuggestion");
const WorkoutPlan = require("./models/WorkoutPlan");
const WorkoutPlanChangeRequest = require("./models/WorkoutPlanChangeRequest");
const app = require("./index");
const http = require("http");

async function run() {
  await connectDB();
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(5001, resolve));
  const BASE = "http://localhost:5001/api";

  async function api(path, method = "GET", body = null, token = null) {
    const headers = { "Content-Type": "application/json" };
    if (token) headers["Authorization"] = `Bearer ${token}`;
    const opts = { method, headers };
    if (body) opts.body = JSON.stringify(body);
    const res = await fetch(`${BASE}${path}`, opts);
    const data = await res.json().catch(() => ({}));
    return { status: res.status, data };
  }

  console.log("=== STARTING INTEGRATION TEST FOR PLAN CHANGE & HEALTH UPDATE ===");

  // 1. Login Trainer and Member
  const tLogin = await api("/auth/login", "POST", { userId: "9876543210", password: "Trainer@123" });
  if (tLogin.status !== 200) throw new Error("Trainer login failed: " + JSON.stringify(tLogin.data));
  const trainerToken = tLogin.data.token;
  const trainerId = tLogin.data.user._id;

  const mLogin = await api("/auth/login", "POST", { userId: "9876543230", password: "Member@123" });
  if (mLogin.status !== 200) throw new Error("Member login failed: " + JSON.stringify(mLogin.data));
  const memberToken = mLogin.data.token;
  const memberId = mLogin.data.user._id;

  console.log("✓ Step 1: Logged in as Trainer & Member");

  // 2. Fetch initial suggestion & approve it
  const sug1 = await api(`/recommendations/workout/${memberId}`, "GET", null, trainerToken);
  console.log("Step 2: Fetched initial suggestion ID:", sug1.data.suggestion?._id, "Status:", sug1.data.suggestion?.status);

  const approve1 = await api(`/recommendations/workout/${sug1.data.suggestion._id}/review`, "PUT", {
    status: "approved",
    reviewedSchedule: sug1.data.suggestion.suggestedSchedule,
    trainerNotes: "Initial routine approved by trainer.",
  }, trainerToken);
  console.log("✓ Step 2: Initial plan approved:", approve1.data.suggestion.status);

  // Check initial active workout plan
  const initialPlan = await WorkoutPlan.findOne({ member: memberId, isActive: true });
  console.log("✓ Initial active WorkoutPlan ID:", initialPlan._id);

  // 3. Member updates health information (adds shoulder impingement and changes fitness goal)
  console.log("Step 3: Member updates health info to 'Shoulder Impingement'...");
  const updateHealth = await api("/member/me", "PUT", {
    fitnessGoal: "weight_loss",
    injuries: "Shoulder Impingement",
    workoutExperience: "1_to_3_years",
  }, memberToken);
  console.log("Update response:", updateHealth.status, updateHealth.data.member?.injuries);
  const updatedInjuries = updateHealth.data.member?.injuries;
  console.log("✓ Member updated health. Injuries:", updatedInjuries);

  // 4. Trainer fetches suggestion again — system should auto-detect health change and regenerate!
  const sug2 = await api(`/recommendations/workout/${memberId}`, "GET", null, trainerToken);
  console.log("Step 4: Trainer fetched suggestion after member health update.");
  console.log("   - healthInfoChanged flag:", sug2.data.healthInfoChanged);
  console.log("   - New suggestion status:", sug2.data.suggestion.status);
  console.log("   - Contraindications applied:", sug2.data.suggestion.contraindicationsApplied);

  if (!sug2.data.healthInfoChanged && sug2.data.suggestion._id === sug1.data.suggestion._id) {
    throw new Error("FAIL: Health info change was NOT detected and same suggestion was returned!");
  }
  console.log("✓ PASS: New suggestion generated adapting to changed health information!");

  // 5. Trainer can click Approve / Reject on this new suggestion
  console.log("Step 5: Testing trainer ability to reject or approve...");
  const rejectTest = await api(`/recommendations/workout/${sug2.data.suggestion._id}/review`, "PUT", {
    status: "rejected",
    trainerNotes: "Need more adjustments before finalizing.",
  }, trainerToken);
  console.log("✓ Suggestion successfully rejected:", rejectTest.data.suggestion.status === "rejected");

  // Force regenerate a fresh plan
  const sug3 = await api(`/recommendations/workout/${memberId}?force=true`, "GET", null, trainerToken);
  console.log("✓ Forced new plan generated:", sug3.data.suggestion._id);

  // Trainer approves this plan
  const approve2 = await api(`/recommendations/workout/${sug3.data.suggestion._id}/review`, "PUT", {
    status: "approved",
    reviewedSchedule: sug3.data.suggestion.suggestedSchedule,
    trainerNotes: "Shoulder-safe plan approved.",
  }, trainerToken);
  console.log("✓ Step 5: Trainer approved new plan successfully!");

  // 6. Member requests a workout plan change
  console.log("Step 6: Member creates a WorkoutPlanChangeRequest...");
  const changeReq = await api("/recommendations/workout-change-requests", "POST", {
    reason: "Shoulder has healed! Please provide an updated routine with different exercise variations.",
  }, memberToken);
  console.log("✓ Change request submitted. Status:", changeReq.data.request.status);

  // 7. Trainer views change requests
  const trainerReqs = await api("/recommendations/workout-change-requests/trainer", "GET", null, trainerToken);
  console.log("✓ Trainer sees pending change requests count:", trainerReqs.data.requests.length);
  const myPendingReq = trainerReqs.data.requests.find((r) => r._id === changeReq.data.request._id);
  if (!myPendingReq) throw new Error("FAIL: Trainer did not receive member change request!");

  // 8. Trainer regenerates plan with force=true (which passes previousExercises to ML)
  const sug4 = await api(`/recommendations/workout/${memberId}?force=true`, "GET", null, trainerToken);
  console.log("✓ New differentiated plan generated for change request:", sug4.data.suggestion._id);

  // Trainer approves the new plan
  const approve3 = await api(`/recommendations/workout/${sug4.data.suggestion._id}/review`, "PUT", {
    status: "approved",
    reviewedSchedule: sug4.data.suggestion.suggestedSchedule,
    trainerNotes: "Fulfilled change request with fresh exercises and progressive volume.",
  }, trainerToken);
  console.log("✓ Trainer approved new plan for change request:", approve3.data.suggestion.status);

  // 9. Verify change request is now fulfilled
  const checkReq = await WorkoutPlanChangeRequest.findById(changeReq.data.request._id);
  console.log("✓ WorkoutPlanChangeRequest status is now:", checkReq.status, "(Fulfilled At:", checkReq.fulfilledAt ? "Yes" : "No", ")");
  if (checkReq.status !== "fulfilled") throw new Error("FAIL: Change request was not marked fulfilled!");

  // 10. Verify history copy preservation in WorkoutPlan
  const allPlans = await WorkoutPlan.find({ member: memberId }).sort({ createdAt: -1 });
  console.log(`✓ Total workout plans in history for member: ${allPlans.length}`);
  const activePlans = allPlans.filter((p) => p.isActive);
  const archivedPlans = allPlans.filter((p) => !p.isActive);

  console.log(`   - Active plans: ${activePlans.length} (must be exactly 1)`);
  console.log(`   - Archived previous copies: ${archivedPlans.length}`);
  console.log(`   - Latest active plan has previousPlanRef:`, activePlans[0].previousPlanRef ? "Yes (Points to " + activePlans[0].previousPlanRef + ")" : "No");

  if (activePlans.length !== 1) throw new Error("FAIL: Must have exactly 1 active workout plan!");
  if (archivedPlans.length === 0) throw new Error("FAIL: Previous workout plans were not preserved in history!");

  console.log("=== ALL INTEGRATION TESTS PASSED SUCCESSFULLY! ===");
  server.close();
  process.exit(0);
}

run().catch((err) => {
  console.error("Test execution failed:", err);
  process.exit(1);
});
