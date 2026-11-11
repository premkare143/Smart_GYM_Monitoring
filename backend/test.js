process.env.JWT_SECRET = "test_secret";
process.env.OWNER_ID = "owner";
process.env.OWNER_PASSWORD = "Owner@123";
process.env.MONGO_URI =
  process.env.MONGO_URI_TEST || "mongodb://127.0.0.1:27017/smart_gym_test";
const mongoose = require("mongoose");
const assert = require("assert");
const app = require("./index");
const connectDB = require("./database");
const seedOwner = require("./helper/seedOwner");
const User = require("./models/User");
const { initGridFS } = require("./gridfs");

(async () => {
  await connectDB();
  initGridFS();
  await User.init().catch(() => {}); // let the startup index build finish (it may fail on old test data)
  await mongoose.connection.dropDatabase(); // wipe old test data
  await User.createIndexes(); // rebuild the unique index on the clean database
  await seedOwner();
  const server = app.listen(0);
  const base = `http://127.0.0.1:${server.address().port}/api`;

  const call = async (method, path, body, token) => {
    const r = await fetch(base + path, {
      method,
      headers: {
        "Content-Type": "application/json",
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    return { status: r.status, data: await r.json() };
  };
  let n = 0;
  const ok = (name, cond) => {
    assert(cond, "FAILED: " + name);
    console.log(`✓ ${++n}. ${name}`);
  };
  const login = (userId, password) =>
    call("POST", "/auth/login", { userId, password });

  // Owner
  ok("wrong password rejected", (await login("owner", "x")).status === 401);
  const o = await login("owner", "Owner@123");
  ok(
    "owner login",
    o.status === 200 && o.data.user.role === "owner" && !o.data.user.password,
  );
  const OT = o.data.token;
  ok(
    "no token blocked",
    (await call("GET", "/owner/dashboard")).status === 401,
  );

  // Create users (mobile = login ID, password auto-generated)
  const q = "What is your favourite food?";
  const t = await call(
    "POST",
    "/owner/users",
    {
      role: "trainer",
      name: "Raj",
      surname: "Patil",
      gender: "male",
      email: "raj@x.com",
      mobile: "9999999999",
      securityQuestion: q,
      securityAnswer: "Pizza",
    },
    OT,
  );
  ok(
    "create trainer: mobile is login ID, password generated",
    t.status === 201 &&
      t.data.user.userId === "9999999999" &&
      t.data.password.length === 8 &&
      !t.data.user.securityAnswer,
  );
  const d = await call(
    "POST",
    "/owner/users",
    {
      role: "dietitian",
      name: "Anu",
      surname: "Shah",
      gender: "female",
      email: "anu@x.com",
      mobile: "8888888888",
      securityQuestion: q,
      securityAnswer: "Pasta",
    },
    OT,
  );
  ok(
    "create dietitian",
    d.status === 201 && d.data.user.userId === "8888888888",
  );
  const m = await call(
    "POST",
    "/owner/users",
    { role: "member", name: "Sam", surname: "Kale", mobile: "7777777777" },
    OT,
  );
  ok(
    "create member",
    m.status === 201 &&
      m.data.user.userId === "7777777777" &&
      m.data.password.length === 8,
  );
  ok(
    "duplicate mobile -> 409",
    (
      await call(
        "POST",
        "/owner/users",
        { role: "member", name: "Dup", surname: "X", mobile: "7777777777" },
        OT,
      )
    ).status === 409,
  );
  ok(
    "invalid mobile -> 400",
    (
      await call(
        "POST",
        "/owner/users",
        { role: "member", name: "A", surname: "B", mobile: "123" },
        OT,
      )
    ).status === 400,
  );
  ok(
    "trainer without security answer -> 400",
    (
      await call(
        "POST",
        "/owner/users",
        {
          role: "trainer",
          name: "A",
          surname: "B",
          gender: "male",
          email: "a@x.com",
          mobile: "6666666666",
        },
        OT,
      )
    ).status === 400,
  );
  ok(
    "cannot create owner via API",
    (
      await call(
        "POST",
        "/owner/users",
        { role: "owner", name: "X", surname: "Y", mobile: "5555555555" },
        OT,
      )
    ).status === 400,
  );

  // Assignment, list, dashboard
  ok(
    "assign trainer+dietitian",
    (
      await call(
        "PUT",
        `/owner/members/${m.data.user._id}/assign`,
        { trainer: t.data.user._id, dietitian: d.data.user._id },
        OT,
      )
    ).status === 200,
  );
  ok(
    "list trainers",
    (await call("GET", "/owner/users?role=trainer", null, OT)).data.count === 1,
  );
  ok(
    "dashboard counts",
    (await call("GET", "/owner/dashboard", null, OT)).data.members === 1,
  );

  // Trainer
  const tl = await login("9999999999", t.data.password);
  ok("trainer logs in with mobile + generated password", tl.status === 200);
  const TT = tl.data.token;
  ok(
    "trainer blocked from owner routes",
    (await call("GET", "/owner/dashboard", null, TT)).status === 403,
  );
  ok(
    "trainer sees own profile",
    (await call("GET", "/staff/me", null, TT)).data.user.userId ===
      "9999999999",
  );
  const up = await call(
    "PUT",
    "/staff/me",
    {
      address: "Pune",
      role: "owner",
      status: "inactive",
      userId: "hack",
      mobile: "1111111111",
    },
    TT,
  );
  ok(
    "trainer edits profile, protected fields ignored",
    up.data.user.address === "Pune" &&
      up.data.user.role === "trainer" &&
      up.data.user.userId === "9999999999" &&
      up.data.user.mobile === "9999999999" &&
      up.data.user.status === "active",
  );
  const am = await call("GET", "/staff/members", null, TT);
  ok(
    "trainer assigned members",
    am.data.count === 1 && am.data.members[0].userId === "7777777777",
  );
  ok(
    "trainer password change",
    (
      await call(
        "PUT",
        "/staff/me/password",
        { currentPassword: t.data.password, newPassword: "newpass1" },
        TT,
      )
    ).status === 200,
  );
  ok(
    "login with new password",
    (await login("9999999999", "newpass1")).status === 200,
  );

  // Dietitian + forgot password
  const dl = await login("8888888888", d.data.password);
  ok(
    "dietitian assigned members",
    (await call("GET", "/staff/members", null, dl.data.token)).data.count === 1,
  );
  ok(
    "forgot: question returned",
    (await call("POST", "/auth/forgot/question", { userId: "8888888888" })).data
      .securityQuestion === q,
  );
  ok(
    "forgot: wrong answer -> 401",
    (
      await call("POST", "/auth/forgot/reset", {
        userId: "8888888888",
        answer: "nope",
        newPassword: "forgot123",
      })
    ).status === 401,
  );
  ok(
    "forgot: correct answer (any case) resets password",
    (
      await call("POST", "/auth/forgot/reset", {
        userId: "8888888888",
        answer: " PASTA ",
        newPassword: "forgot123",
      })
    ).status === 200,
  );
  ok(
    "login with reset password",
    (await login("8888888888", "forgot123")).status === 200,
  );

  // Member
  const ml = await login("7777777777", m.data.password);
  ok("member logs in with mobile", ml.status === 200);
  ok(
    "member blocked from staff routes",
    (await call("GET", "/staff/me", null, ml.data.token)).status === 403,
  );
  ok(
    "member has no password recovery",
    (await call("POST", "/auth/forgot/question", { userId: "7777777777" }))
      .status === 404,
  );

  // Lockout after 5 wrong answers, formal application submitted, then cleared by owner reset
  for (let i = 0; i < 5; i++)
    await call("POST", "/auth/forgot/reset", {
      userId: "9999999999",
      answer: "wrong",
      newPassword: "abcdef",
    });
  ok(
    "forgot: locked after 5 wrong answers",
    (
      await call("POST", "/auth/forgot/reset", {
        userId: "9999999999",
        answer: "pizza",
        newPassword: "abcdef",
      })
    ).status === 403,
  );

  // Security gate check: Owner CANNOT reset without pending request
  const unauthReset = await call(
    "PUT",
    `/owner/users/${t.data.user._id}/password`,
    null,
    OT,
  );
  ok("owner blocked from reset without pending request", unauthReset.status === 403);

  // User submits password reset application
  const applyRes = await call("POST", "/auth/apply-password-reset", {
    userId: "9999999999",
    reason: "Locked out due to security question attempts",
  });
  ok("user submits password reset application", applyRes.status === 201);

  const rp = await call(
    "PUT",
    `/owner/users/${t.data.user._id}/password`,
    null,
    OT,
  );
  ok(
    "owner generates new password with approved request",
    rp.status === 200 &&
      rp.data.password.length === 8 &&
      (await login("9999999999", rp.data.password)).status === 200,
  );
  ok(
    "lock cleared after owner reset",
    (
      await call("POST", "/auth/forgot/reset", {
        userId: "9999999999",
        answer: "pizza",
        newPassword: "again123",
      })
    ).status === 200,
  );

  // Owner edits (mobile change updates login ID), deactivates, deletes
  const ed = await call(
    "PUT",
    `/owner/users/${d.data.user._id}`,
    { surname: "Mehta", mobile: "8888800000" },
    OT,
  );
  ok(
    "owner edits dietitian, login ID follows mobile",
    ed.status === 200 &&
      ed.data.user.userId === "8888800000" &&
      (await login("8888800000", "forgot123")).status === 200,
  );
  ok(
    "owner deactivates trainer",
    (
      await call(
        "PUT",
        `/owner/users/${t.data.user._id}`,
        { status: "inactive" },
        OT,
      )
    ).status === 200,
  );
  ok(
    "inactive login blocked",
    (await login("9999999999", "again123")).status === 403,
  );
  ok(
    "inactive token rejected",
    (await call("GET", "/staff/me", null, TT)).status === 401,
  );
  ok(
    "owner deletes trainer",
    (await call("DELETE", `/owner/users/${t.data.user._id}`, null, OT))
      .status === 200,
  );
  ok(
    "member assignment cleared after delete",
    (await call("GET", `/owner/users/${m.data.user._id}`, null, OT)).data.user
      .assignedTrainer === null,
  );

  // ── PHASE 2 EXTENDED TESTS ──────────────────────────────────────────────────
  // 1. Create active trainer t2 and dietitian d2 (morning shift)
  const t2 = await call(
    "POST",
    "/owner/users",
    {
      role: "trainer",
      name: "Vikram",
      surname: "Rathod",
      gender: "male",
      email: "vikram@x.com",
      mobile: "9999900002",
      securityQuestion: q,
      securityAnswer: "Apples",
      specialization: "Strength",
    },
    OT,
  );
  ok("create second trainer t2", t2.status === 201);
  const t2Login = await login("9999900002", t2.data.password);
  const T2T = t2Login.data.token;

  const d2 = await call(
    "POST",
    "/owner/users",
    {
      role: "dietitian",
      name: "Pooja",
      surname: "Kulkarni",
      gender: "female",
      email: "pooja@x.com",
      mobile: "8888800002",
      securityQuestion: q,
      securityAnswer: "Oranges",
      shift: "morning",
      specialization: "Weight Loss",
    },
    OT,
  );
  ok("create morning dietitian d2", d2.status === 201);
  const d2Login = await login("8888800002", d2.data.password);
  const D2T = d2Login.data.token;

  // 2. Owner creates a morning time slot for t2
  const slotRes = await call(
    "POST",
    "/owner/time-slots",
    {
      trainerId: t2.data.user._id,
      day: "Monday",
      startTime: "07:00",
      endTime: "08:00",
      shift: "morning",
    },
    OT,
  );
  ok("owner creates time slot for t2", slotRes.status === 201);
  const slotId = slotRes.data.slot._id;

  // 3. Create member m2
  const m2 = await call(
    "POST",
    "/owner/users",
    { role: "member", name: "Rohan", surname: "Jadhav", mobile: "7777700002" },
    OT,
  );
  ok("create member m2", m2.status === 201);
  const m2Login = await login("7777700002", m2.data.password);
  const M2T = m2Login.data.token;

  // 4. Member profile submission
  const profSub = await call(
    "POST",
    "/member/me/submit",
    {
      height: 175,
      weight: 72,
      bodyFat: 16,
      fitnessLevel: "intermediate",
      fitnessGoal: "muscle_building",
      workoutExperience: "1_to_3_years",
      dietPreference: "non_vegetarian",
    },
    M2T,
  );
  ok(
    "member first-time profile submission",
    profSub.status === 200 && profSub.data.member.profileSubmitted === true,
  );

  // 5. Cannot resubmit profile
  const profResub = await call(
    "POST",
    "/member/me/submit",
    { height: 180 },
    M2T,
  );
  ok("resubmission rejected", profResub.status === 400);

  // 6. Member update profile
  const profUp = await call(
    "PUT",
    "/member/me",
    { medicalConditions: "None", allergies: "Peanuts" },
    M2T,
  );
  ok("member profile update", profUp.status === 200 && profUp.data.member.allergies === "Peanuts");

  // 7. Member lists available slots for trainer t2
  const availSlots = await call(
    "GET",
    `/member/trainers/${t2.data.user._id}/slots`,
    null,
    M2T,
  );
  ok("list available trainer slots", availSlots.status === 200 && availSlots.data.slots.length === 1);

  // 8. Member selects trainer + slot -> auto-assigns morning dietitian d2
  const selectRes = await call(
    "POST",
    "/member/select-trainer",
    { trainerId: t2.data.user._id, timeSlotId: slotId },
    M2T,
  );
  ok(
    "member selects trainer and slot; dietitian auto-assigned",
    selectRes.status === 200 &&
      selectRes.data.member.assignedTrainer._id === t2.data.user._id &&
      selectRes.data.member.assignedDietitian._id === d2.data.user._id &&
      selectRes.data.member.assignmentStatus === "active",
  );

  // 9. Member m3 tries to select the same already-booked slot -> 409 conflict
  const m3 = await call(
    "POST",
    "/owner/users",
    { role: "member", name: "Neha", surname: "Sharma", mobile: "7777700003" },
    OT,
  );
  const m3Login = await login("7777700003", m3.data.password);
  const M3T = m3Login.data.token;
  const conflictRes = await call(
    "POST",
    "/member/select-trainer",
    { trainerId: t2.data.user._id, timeSlotId: slotId },
    M3T,
  );
  ok("double booking rejected with 409", conflictRes.status === 409);

  // 10. Workout plan lifecycle
  const wpCreate = await call(
    "POST",
    "/workout-plans",
    {
      memberId: m2.data.user._id,
      weeklyPlan: [
        {
          day: 1,
          focus: "Chest",
          exercises: [{ name: "Bench Press", sets: 3, reps: "10" }],
        },
      ],
      notes: "Drink water",
    },
    T2T,
  );
  ok(
    "trainer creates workout plan (pending status)",
    wpCreate.status === 201 && wpCreate.data.plan.status === "pending",
  );
  const wpId = wpCreate.data.plan._id;

  // Member should NOT see pending plan as final approved plan
  const myApprovedWpBefore = await call("GET", "/workout-plans/my/approved", null, M2T);
  ok("member approved workout plan is null before approval", myApprovedWpBefore.data.plan === null);

  // Owner approves workout plan
  const wpApprove = await call("PUT", `/workout-plans/${wpId}/finalize`, null, OT);
  ok("owner approves workout plan", wpApprove.status === 200 && wpApprove.data.plan.status === "approved");

  // Member now sees approved workout plan
  const myApprovedWpAfter = await call("GET", "/workout-plans/my/approved", null, M2T);
  ok("member sees approved workout plan as final", myApprovedWpAfter.data.plan?.status === "approved");

  // 11. Diet plan lifecycle
  const dpCreate = await call(
    "POST",
    "/diet-plans",
    {
      memberId: m2.data.user._id,
      meals: [
        {
          mealName: "Breakfast",
          mealTime: "08:00",
          items: [{ food: "Eggs & Oats", quantityGrams: 150, calories: 300, proteinG: 18 }],
        },
      ],
      notes: "Low carb",
    },
    D2T,
  );
  ok(
    "dietitian creates diet plan (pending status)",
    dpCreate.status === 201 && dpCreate.data.plan.status === "pending",
  );
  const dpId = dpCreate.data.plan._id;

  const dpApprove = await call("PUT", `/diet-plans/${dpId}/finalize`, null, OT);
  ok("owner approves diet plan", dpApprove.status === 200 && dpApprove.data.plan.status === "approved");

  const myApprovedDp = await call("GET", "/diet-plans/my/approved", null, M2T);
  ok("member sees approved diet plan", myApprovedDp.data.plan?.status === "approved");

  // 12. Change request workflow
  const crCreate = await call(
    "POST",
    "/member/change-requests",
    { type: "trainer", reason: "Need different schedule" },
    M2T,
  );
  ok(
    "member creates trainer change request",
    crCreate.status === 201 && crCreate.data.changeRequest.status === "pending",
  );
  const crId = crCreate.data.changeRequest._id;

  // Duplicate pending change request of same type rejected
  const dupCr = await call(
    "POST",
    "/member/change-requests",
    { type: "trainer", reason: "Another reason" },
    M2T,
  );
  ok("duplicate pending change request rejected with 409", dupCr.status === 409);

  // Create third trainer t3 to replace t2
  const t3 = await call(
    "POST",
    "/owner/users",
    {
      role: "trainer",
      name: "Sanjay",
      surname: "Dutt",
      gender: "male",
      email: "sanjay@x.com",
      mobile: "9999900003",
      securityQuestion: q,
      securityAnswer: "Mangoes",
    },
    OT,
  );

  // Owner approves change request
  const crApprove = await call(
    "PUT",
    `/assignments/change-requests/${crId}/approve`,
    { newAssigneeId: t3.data.user._id },
    OT,
  );
  ok(
    "owner approves change request with replacement",
    crApprove.status === 200 && crApprove.data.changeRequest.status === "approved",
  );

  // Check assignment history for m2
  const hist = await call("GET", `/assignments/history/${m2.data.user._id}`, null, OT);
  ok(
    "assignment history preserved for member",
    hist.status === 200 &&
      hist.data.history.length > 0 &&
      hist.data.history[0].person._id === t2.data.user._id,
  );

  // 13. GridFS Document upload and retrieval test
  const form = new FormData();
  const pdfBytes = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34]); // %PDF-1.4 header
  const pdfBlob = new Blob([pdfBytes], { type: "application/pdf" });
  form.append("file", pdfBlob, "trainer_cert.pdf");
  form.append("docType", "certificate");
  form.append("name", "ACE Personal Trainer Certification");
  form.append("issuingOrg", "ACE Fitness");

  const docUpRes = await fetch(`${base}/documents/upload`, {
    method: "POST",
    headers: { Authorization: `Bearer ${T2T}` },
    body: form,
  });
  const docUpData = await docUpRes.json();
  ok("trainer uploads certificate to GridFS", docUpRes.status === 201 && docUpData.document.gridfsFileId);
  const gridfsFileId = docUpData.document.gridfsFileId;

  // Stream document from GridFS
  const docViewRes = await fetch(`${base}/documents/${gridfsFileId}/view`, {
    headers: { Authorization: `Bearer ${T2T}` },
  });
  ok(
    "stream document from GridFS",
    docViewRes.status === 200 && docViewRes.headers.get("content-type")?.includes("application/pdf"),
  );

  // 14. AI Workout Suggestion & Trainer Review Loop
  // Trainer triggers/fetches AI suggestion for member m2
  const aiSugRes = await call("GET", `/recommendations/workout/${m2.data.user._id}`, null, T2T);
  ok("trainer fetches AI workout suggestion", aiSugRes.status === 200 && aiSugRes.data.available === true);
  const sugId = aiSugRes.data.suggestion._id;

  // Member tries to read before trainer approves -> should be unavailable
  const memBefore = await call("GET", "/recommendations/member/my-suggestions", null, M2T);
  ok("member cannot see unapproved AI suggestion", memBefore.status === 200 && memBefore.data.available === false);

  // Trainer reviews, adds notes, and approves
  const reviewRes = await call(
    "PUT",
    `/recommendations/workout/${sugId}/review`,
    {
      status: "approved",
      trainerNotes: "Focus strictly on form for bench press and controlled squats.",
    },
    T2T,
  );
  ok("trainer approves AI suggestion", reviewRes.status === 200 && reviewRes.data.suggestion.status === "approved");

  // Member can now fetch approved suggestion
  const memAfter = await call("GET", "/recommendations/member/my-suggestions", null, M2T);
  ok(
    "member sees approved suggestion with trainer notes",
    memAfter.status === 200 &&
      memAfter.data.available === true &&
      memAfter.data.suggestion.trainerNotes.includes("Focus strictly on form"),
  );

  // 15. Recommendations general endpoint test
  const recRes = await call("GET", "/recommendations", null, M2T);
  ok("recommendations status returns active", recRes.status === 200 && recRes.data.status === "active");

  // 16. Logout
  ok("logout", (await call("POST", "/auth/logout", null, OT)).status === 200);

  console.log(`\nAll ${n} checks passed!`);
  server.close();
  await mongoose.disconnect();
})().catch((e) => {
  console.error("Test error:", e);
  process.exit(1);
});

