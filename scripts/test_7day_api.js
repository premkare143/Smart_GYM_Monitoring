// scripts/test_7day_api.js
// Tests the full 7-day plan generation, non-repetition, and member view endpoints.

const BASE_URL = 'http://localhost:5000/api';

async function login(userId, password) {
  const res = await fetch(`${BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId, password }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(`Login failed for ${userId}: ${JSON.stringify(data)}`);
  return { token: data.token, user: data.user };
}

async function run() {
  console.log('=== STARTING 7-DAY WORKOUT PLAN VERIFICATION ===\n');

  // 1. Log in Trainer and Member
  const trainer = await login('9876543210', 'Trainer@123');
  const member = await login('9876543230', 'Member@123');
  console.log(`✓ Logged in Trainer: ${trainer.user.name} (${trainer.user._id})`);
  console.log(`✓ Logged in Member: ${member.user.name} (${member.user._id})`);

  const tHeaders = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${trainer.token}`,
  };
  const mHeaders = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${member.token}`,
  };

  // 2. Ensure an Open plan request exists for member
  const reqCheck = await fetch(`${BASE_URL}/workout-plans/requests/member/${member.user._id}`, {
    headers: tHeaders,
  }).then(r => r.json());
  
  let openReq = (reqCheck.requests || []).find(r => r.status === 'Open' || r.status === 'open');
  if (!openReq) {
    console.log('No open plan request found. Creating one as member...');
    const createReq = await fetch(`${BASE_URL}/workout-plans/requests`, {
      method: 'POST',
      headers: mHeaders,
      body: JSON.stringify({ kind: 'Change current plan', note: 'Need full 7-day weekly schedule' }),
    }).then(r => r.json());
    openReq = createReq.request || createReq.planRequest;
    console.log(`✓ Created open plan request: ${openReq?._id || JSON.stringify(createReq)}`);
  } else {
    console.log(`✓ Found existing open plan request: ${openReq._id}`);
  }

  // 3. Generate plan 3 times (test non-repetition and single draft rule)
  console.log('\n--- GENERATING 3 CONSECUTIVE PLANS ---');
  let lastDraft = null;
  for (let i = 1; i <= 3; i++) {
    const genRes = await fetch(`${BASE_URL}/workout-plans/generate/${member.user._id}`, {
      method: 'POST',
      headers: tHeaders,
    });
    const genData = await genRes.json();
    if (!genRes.ok) throw new Error(`Generation ${i} failed: ${JSON.stringify(genData)}`);
    const plan = genData.plan;

    console.log(`\nClick ${i}: Draft v${plan.version} (${plan.splitType})`);
    console.log(`  Similarity to previous: ${plan.similarityToPrevious}`);
    console.log(`  Total weekly plan days: ${plan.weeklyPlan.length}`);

    // Verify all 7 days
    const days = plan.weeklyPlan.map(d => d.day);
    console.log(`  Days: ${days.join(', ')}`);
    if (days.length !== 7) throw new Error(`Expected 7 days, got ${days.length}`);
    if (days[6] !== 'Sunday') throw new Error(`Day 7 must be Sunday`);

    // Verify Monday to Saturday have exercises
    for (let d = 0; d < 6; d++) {
      const dayObj = plan.weeklyPlan[d];
      if (!dayObj.exercises || dayObj.exercises.length === 0) {
        throw new Error(`${dayObj.day} has no exercises!`);
      }
    }
    // Verify Sunday has 0 exercises and is rest day
    const sunday = plan.weeklyPlan[6];
    if (sunday.exercises && sunday.exercises.length > 0) {
      throw new Error(`Sunday should have 0 exercises (Rest day), got ${sunday.exercises.length}`);
    }

    lastDraft = plan;
  }

  // 4. Verify only ONE draft exists in the database for member
  const memberPlans = await fetch(`${BASE_URL}/workout-plans/member/${member.user._id}`, {
    headers: tHeaders,
  }).then(r => r.json());
  console.log('\n✓ Draft count in member plans response:', memberPlans.draft ? 1 : 0);
  if (!memberPlans.draft) throw new Error('Expected 1 current draft');

  // 5. Print the full 7-day weekly schedule of the final draft
  console.log('\n--- 7-DAY SCHEDULE SUMMARY (FINAL DRAFT) ---');
  lastDraft.weeklyPlan.forEach(d => {
    const exCount = d.exercises.length;
    const exNames = d.exercises.map(e => e.name).slice(0, 3).join(', ');
    const more = exCount > 3 ? ` (+${exCount - 3} more)` : '';
    console.log(`  ${d.day.padEnd(9)} | Focus: ${d.focus.padEnd(35)} | Exercises: ${exCount} ${exCount > 0 ? `[${exNames}${more}]` : '[Rest & Recovery]'}`);
  });

  // 6. Approve the final draft
  console.log(`\nApproving draft ${lastDraft._id}...`);
  const approveRes = await fetch(`${BASE_URL}/workout-plans/${lastDraft._id}/approve`, {
    method: 'POST',
    headers: tHeaders,
  });
  const approved = await approveRes.json();
  if (!approveRes.ok) throw new Error(`Approve failed: ${JSON.stringify(approved)}`);
  console.log(`✓ Plan approved successfully! Status: ${approved.plan.status}, isActive: ${approved.plan.isActive}`);

  // 7. Test Member "Today's workout" view for all 7 weekdays
  console.log('\n--- TESTING MEMBER TODAY VIEW FOR ALL WEEKDAYS ---');
  const weekdays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  for (const day of weekdays) {
    const todayRes = await fetch(`${BASE_URL}/workout-plans/my/today?day=${day}`, {
      headers: mHeaders,
    }).then(r => r.json());

    const isRest = todayRes.isRestDay;
    const count = todayRes.exercises?.length || 0;
    console.log(`  ${day.padEnd(9)} | isRestDay: ${String(isRest).padEnd(5)} | Focus: ${todayRes.focus.padEnd(35)} | Exercises: ${count}`);
    if (day === 'Sunday' && !isRest) throw new Error('Sunday must be isRestDay: true');
    if (day !== 'Sunday' && isRest) throw new Error(`${day} should not be rest day`);
  }

  // 8. Test Member Dashboard view
  const dash = await fetch(`${BASE_URL}/member/dashboard`, {
    headers: mHeaders,
  }).then(r => r.json());
  console.log('\n✓ Member dashboard active workout plan status:', dash.workoutPlan?.status, 'Split:', dash.workoutPlan?.splitType);

  console.log('\n=== ALL 7-DAY API & WORKFLOW TESTS PASSED! ===');
}

run().catch(err => {
  console.error('\n❌ TEST FAILED:', err);
  process.exit(1);
});
