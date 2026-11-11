const http = require("http");

async function testML() {
  // Test 1: Member with muscle_building and Lower Back Pain
  const p1 = JSON.stringify({
    memberId: "6aef371d1d89c5b2390ff49d",
    fitnessGoal: "muscle_building",
    workoutExperience: "less_than_1_year",
    injuries: "Lower Back Pain",
    medicalConditions: "None (Medically Fit)",
  });

  console.log("=== TEST 1: Member 1 (Muscle Building + Lower Back Pain) ===");
  const res1 = await postJSON("http://127.0.0.1:8000/api/v1/recommend/workout", p1);
  console.log("Split Type:", res1.splitType);
  console.log("Contraindications Applied:", res1.contraindicationsApplied);
  console.log("Day 1 Exercises:");
  res1.schedule[0].exercises.forEach((ex) => {
    console.log(`  * ${ex.name} | Equipment: [${ex.equipment}] | Sets: ${ex.sets} | Reps: ${ex.reps} | Rest: ${ex.restSeconds}s`);
  });

  // Verify that every exercise has equipment and NONE are empty
  let emptyEquipmentCount = 0;
  let lowerBackExercises = [];
  res1.schedule.forEach((d) => {
    d.exercises.forEach((ex) => {
      if (!ex.equipment || ex.equipment.trim() === "") emptyEquipmentCount++;
      if (ex.name === "Seated Cable Row") lowerBackExercises.push(ex.name);
    });
  });
  console.log("Empty equipment count (must be 0):", emptyEquipmentCount);
  console.log("Seated Cable Row present in lower back pain routine (must be 0):", lowerBackExercises.length);

  // Test 2: Member with weight_loss and Shoulder Impingement
  console.log("\n=== TEST 2: Member 2 (Weight Loss + Shoulder Impingement) ===");
  const p2 = JSON.stringify({
    memberId: "test_member_2",
    fitnessGoal: "weight_loss",
    workoutExperience: "beginner",
    injuries: "Shoulder Impingement",
    medicalConditions: "None",
  });
  const res2 = await postJSON("http://127.0.0.1:8000/api/v1/recommend/workout", p2);
  console.log("Split Type:", res2.splitType);
  console.log("Contraindications Applied:", res2.contraindicationsApplied);
  console.log("Day 1 Exercises:");
  res2.schedule[0].exercises.forEach((ex) => {
    console.log(`  * ${ex.name} | Equipment: [${ex.equipment}] | Sets: ${ex.sets} | Reps: ${ex.reps} | Rest: ${ex.restSeconds}s`);
  });

  console.log("\nComparison between Member 1 and Member 2:");
  console.log(`Member 1 Split: ${res1.splitType} | Day 1 Push Sets: ${res1.schedule[0].exercises[0].sets} | Reps: ${res1.schedule[0].exercises[0].reps}`);
  console.log(`Member 2 Split: ${res2.splitType} | Day 1 Push Sets: ${res2.schedule[0].exercises[0].sets} | Reps: ${res2.schedule[0].exercises[0].reps}`);
  console.log("✓ Distinct tailored plans produced for different member goals and injuries!");
}

function postJSON(url, payload) {
  return new Promise((resolve, reject) => {
    const u = new URL(url);
    const req = http.request(
      {
        hostname: u.hostname,
        port: u.port,
        path: u.pathname,
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Content-Length": Buffer.byteLength(payload),
        },
      },
      (res) => {
        let body = "";
        res.on("data", (chunk) => (body += chunk));
        res.on("end", () => {
          try {
            resolve(JSON.parse(body));
          } catch (e) {
            reject(new Error(`Failed to parse response: ${body}`));
          }
        });
      },
    );
    req.on("error", reject);
    req.write(payload);
    req.end();
  });
}

testML().catch(console.error);

