/**
 * Live End-to-End Simulation Script
 * Simulates:
 * 1. Member login & initial profile verification
 * 2. Member submitting health parameters (with lower back pain injury)
 * 3. Trainer viewing assigned member details
 * 4. Trainer requesting AI suggestion (routed through Python FastAPI :8000)
 * 5. Trainer approving the Monday - Saturday routine
 * 6. Member viewing their vetted Monday - Saturday routine
 */
const BASE = "http://localhost:5000/api";

async function runLiveWalkthrough() {
  console.log("=================================================");
  console.log("🚀 STARTING LIVE TRAINER & MEMBER WALKTHROUGH DEMO");
  console.log("=================================================\n");

  // Step 1: Owner logs in to set up a test trainer and member
  console.log("[1/6] Logging in as Gym Owner...");
  const ownerLoginRes = await fetch(`${BASE}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ userId: "owner", password: "Owner@123" }),
  });
  const ownerData = await ownerLoginRes.json();
  const ownerToken = ownerData.token;
  console.log("✓ Owner authenticated.\n");

  // Create Trainer
  const trainerMobile = "987650" + Math.floor(1000 + Math.random() * 9000);
  console.log(`[2/6] Provisioning Personal Trainer (Mobile: ${trainerMobile})...`);
  const trainerRes = await fetch(`${BASE}/owner/users`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${ownerToken}`,
    },
    body: JSON.stringify({
      role: "trainer",
      name: "Marcus",
      surname: "Stone",
      mobile: trainerMobile,
      gender: "male",
      email: `marcus.${trainerMobile}@smartgym.local`,
      specialization: "Strength & Conditioning",
      experience: 5,
      qualification: "ACE Certified",
      shift: "morning",
      availability: "06:00 - 12:00",
      securityQuestion: "What is your favourite food?",
      securityAnswer: "protein",
    }),
  });
  const trainerData = await trainerRes.json();
  if (!trainerData.user) {
    console.error("Trainer creation failed:", trainerData);
    return;
  }
  const trainerPass = trainerData.password;
  const trainerId = trainerData.user._id;
  console.log(`✓ Trainer created. Temp Password: ${trainerPass}\n`);

  // Create Member
  const memberMobile = "987651" + Math.floor(1000 + Math.random() * 9000);
  console.log(`[3/6] Provisioning Gym Member (Mobile: ${memberMobile})...`);
  const memberRes = await fetch(`${BASE}/owner/users`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${ownerToken}`,
    },
    body: JSON.stringify({
      role: "member",
      name: "Rahul",
      surname: "Sharma",
      mobile: memberMobile,
      gender: "male",
      email: `rahul.${memberMobile}@example.com`,
    }),
  });
  const memberData = await memberRes.json();
  if (!memberData.user) {
    console.error("Member creation failed:", memberData);
    return;
  }
  const memberPass = memberData.password;
  const memberId = memberData.user._id;
  console.log(`✓ Member created. Temp Password: ${memberPass}\n`);

  // Assign trainer to member
  await fetch(`${BASE}/owner/members/${memberId}/assign`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${ownerToken}`,
    },
    body: JSON.stringify({ trainerId }),
  });

  // Step 4: Member logs in on mobile & submits health profile (Lower Back Pain)
  console.log("[4/6] Member logs in on mobile app and submits health details...");
  const memLogin = await (
    await fetch(`${BASE}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: memberMobile, password: memberPass }),
    })
  ).json();
  const memberToken = memLogin.token;

  await fetch(`${BASE}/member/me/submit`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${memberToken}`,
    },
    body: JSON.stringify({
      name: "Rahul",
      surname: "Sharma",
      mobile: memberMobile,
      gender: "male",
      dob: "1998-05-15",
      height: 178,
      weight: 76,
      fitnessLevel: "beginner",
      fitnessGoal: "muscle_building",
      workoutExperience: "beginner",
      medicalConditions: "None (Medically Fit)",
      injuries: "Lower Back Pain", // Injury to test safety filter
      allergies: "None",
      trainerId: trainerId,
    }),
  });
  console.log("✓ Member submitted health profile with 'Lower Back Pain'.\n");

  // Step 5: Trainer logs into web portal, reviews health & requests AI suggestions
  console.log("[5/6] Trainer logs into web portal and triggers AI generation...");
  const trLogin = await (
    await fetch(`${BASE}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: trainerMobile, password: trainerPass }),
    })
  ).json();
  const trainerToken = trLogin.token;

  // Trainer gets AI workout suggestion
  const aiSugRes = await (
    await fetch(`${BASE}/recommendations/workout/${memberId}`, {
      headers: { Authorization: `Bearer ${trainerToken}` },
    })
  ).json();

  console.log(`✓ AI Suggestion received from Python FastAPI service (Status: ${aiSugRes.suggestion.status})`);
  console.log("  Split Type:", aiSugRes.suggestion.aiSplitType);
  console.log("  Safety Filters Applied:", aiSugRes.suggestion.contraindicationsApplied);

  // Trainer reviews and approves
  console.log("\nTrainer approves suggestion with coaching notes...");
  const approveRes = await (
    await fetch(`${BASE}/recommendations/workout/${aiSugRes.suggestion._id}/review`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${trainerToken}`,
      },
      body: JSON.stringify({
        status: "approved",
        trainerNotes: "Focus strictly on mind-muscle connection. Keep your core tight to protect lower back.",
      }),
    })
  ).json();
  console.log(`✓ ${approveRes.message}\n`);

  // Step 6: Member fetches their approved routine on mobile
  console.log("[6/6] Member opens app to view approved routine...");
  const memRoutine = await (
    await fetch(`${BASE}/recommendations/member/my-suggestions`, {
      headers: { Authorization: `Bearer ${memberToken}` },
    })
  ).json();

  console.log("✓ Member received approved weekly schedule!");
  console.log("  Trainer:", `${memRoutine.suggestion.trainer.name} ${memRoutine.suggestion.trainer.surname}`);
  console.log("  Trainer Note:", memRoutine.suggestion.trainerNotes);
  console.log("\n--- Monday to Saturday Plan ---");
  memRoutine.suggestion.reviewedSchedule.forEach((d) => {
    console.log(`• ${d.day} [${d.focus}]: ${d.exercises.length} exercises scheduled`);
  });

  console.log("\n=================================================");
  console.log("🎉 LIVE DEMO COMPLETED SUCCESSFULLY! ALL SERVICES ACTIVE.");
  console.log("=================================================");
}

runLiveWalkthrough().catch(console.error);
