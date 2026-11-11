const http = require('http');

function request(options, body) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, headers: res.headers, data: JSON.parse(data) });
        } catch {
          resolve({ status: res.statusCode, headers: res.headers, data });
        }
      });
    });
    req.on('error', reject);
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

async function testB3() {
  console.log("=== Testing B3: Health History Versioning, Locking, and Access Control ===");

  // 1. Login as owner
  const ownerLogin = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/auth/login',
    method: 'POST',
    headers: { 'Content-Type': 'application/json' }
  }, { userId: 'owner', password: 'Owner@123' });
  const ownerToken = ownerLogin.data.token;

  // Clean up any test user with mobile 9876543971
  const mongoose = require('../backend/node_modules/mongoose');
  await mongoose.connect('mongodb://127.0.0.1:27017/smart_gym');
  await mongoose.connection.db.collection('users').deleteMany({ mobile: '9876543971' });

  // Get Vikram Rathore (morning trainer) and Ananya Deshmukh (evening trainer)
  const trainerVikram = await mongoose.connection.db.collection('users').findOne({ mobile: '9876543210' });
  const trainerAnanya = await mongoose.connection.db.collection('users').findOne({ mobile: '9876543211' });

  // 2. Create test member
  const mRes = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/owner/users',
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${ownerToken}` }
  }, { role: 'member', name: 'HealthM1', surname: 'Test', mobile: '9876543971', gender: 'male' });
  const memberPass = mRes.data.password;
  const memberId = mRes.data.user._id;

  // Login as member
  const mLogin = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/auth/login',
    method: 'POST',
    headers: { 'Content-Type': 'application/json' }
  }, { userId: '9876543971', password: memberPass });
  const memberToken = mLogin.data.token;

  console.log("1. Created and logged in test member.");

  // 3. Member submits initial profile with Vikram as trainer -> Creates HealthRecord v1
  const submitRes = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/member/me/submit',
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${memberToken}` }
  }, {
    height: 175,
    weight: 70,
    fitnessLevel: 'beginner',
    fitnessGoal: 'weight_loss',
    workoutExperience: 'none',
    trainerId: trainerVikram._id.toString(),
    injuries: 'None',
    dietPreference: 'vegetarian'
  });

  if (submitRes.status !== 200) throw new Error(`Submit failed: ${JSON.stringify(submitRes.data)}`);
  console.log("2. Member submitted initial profile (v1 created).");

  // Verify v1 in DB and via member API
  const v1Member = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/member/health',
    method: 'GET',
    headers: { 'Authorization': `Bearer ${memberToken}` }
  });
  if (v1Member.status !== 200 || !v1Member.data.currentRecord || v1Member.data.currentRecord.version !== 1) {
    throw new Error(`Failed to get v1 health record: ${JSON.stringify(v1Member.data)}`);
  }
  console.log("3. Verified: HealthRecord v1 exists and isCurrent=true.");

  // 4. Try to edit health field in app directly via updateProfile -> MUST BE BLOCKED (403)
  const directUpdate = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/member/me',
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${memberToken}` }
  }, { weight: 85, injuries: 'Lower back pain' });

  if (directUpdate.status !== 403) {
    throw new Error(`Expected direct health update to be blocked with 403, got ${directUpdate.status}: ${JSON.stringify(directUpdate.data)}`);
  }
  console.log(`4. Verified: Direct health update correctly blocked: "${directUpdate.data.message}"`);

  // 5. Send a health request to Owner: add "Lower back pain, active"
  const hrRes = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/member/health-requests',
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${memberToken}` }
  }, {
    reason: "Injured lower back during training session",
    proposedValues: {
      injuries: "Lower back pain",
      weightKg: 72,
    }
  });

  if (hrRes.status !== 201) throw new Error(`Health request failed: ${JSON.stringify(hrRes.data)}`);
  const requestId = hrRes.data.request._id;
  console.log("5. Health change request submitted by member (status: pending).");

  // 6. Owner approves request -> Creates HealthRecord v2
  const approveRes = await request({
    hostname: 'localhost',
    port: 5000,
    path: `/api/owner/health-requests/${requestId}`,
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${ownerToken}` }
  }, {
    status: 'approved',
    decisionNote: 'Approved after doctor verification',
  });

  if (approveRes.status !== 200) throw new Error(`Owner approve failed: ${JSON.stringify(approveRes.data)}`);
  console.log("6. Owner approved request -> HealthRecord v2 created.");

  // 7. Verify two versions in database and APIs
  const ownerCheck = await request({
    hostname: 'localhost',
    port: 5000,
    path: `/api/owner/members/${memberId}/health`,
    method: 'GET',
    headers: { 'Authorization': `Bearer ${ownerToken}` }
  });
  if (ownerCheck.data.history.length !== 2) {
    throw new Error(`Expected 2 versions in history, got ${ownerCheck.data.history.length}`);
  }
  if (ownerCheck.data.currentRecord.version !== 2) {
    throw new Error(`Expected currentRecord version 2, got ${ownerCheck.data.currentRecord.version}`);
  }
  console.log("7. Verified: Owner sees exactly 2 health versions (v2 current, v1 archived).");

  // 8. Trainer Vikram (assigned trainer) logs in and checks member's health -> SUCCEEDS
  const tVikramLogin = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/auth/login',
    method: 'POST',
    headers: { 'Content-Type': 'application/json' }
  }, { userId: '9876543210', password: 'Trainer@123' });
  const tVikramToken = tVikramLogin.data.token;

  const vikramCheck = await request({
    hostname: 'localhost',
    port: 5000,
    path: `/api/staff/members/${memberId}/health`,
    method: 'GET',
    headers: { 'Authorization': `Bearer ${tVikramToken}` }
  });
  if (vikramCheck.status !== 200 || vikramCheck.data.history.length !== 2) {
    throw new Error(`Assigned trainer Vikram failed to fetch health: status=${vikramCheck.status}`);
  }
  console.log("8. Verified: Assigned trainer Vikram can view current record and full history (2 versions).");

  // 9. Trainer Ananya (unassigned trainer) tries to check member's health -> MUST GET 403
  const tAnanyaLogin = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/auth/login',
    method: 'POST',
    headers: { 'Content-Type': 'application/json' }
  }, { userId: '9876543211', password: 'Trainer@123' });
  const tAnanyaToken = tAnanyaLogin.data.token;

  const ananyaCheck = await request({
    hostname: 'localhost',
    port: 5000,
    path: `/api/staff/members/${memberId}/health`,
    method: 'GET',
    headers: { 'Authorization': `Bearer ${tAnanyaToken}` }
  });
  if (ananyaCheck.status !== 403) {
    throw new Error(`Expected unassigned trainer Ananya to get 403 Forbidden, got ${ananyaCheck.status}`);
  }
  console.log(`9. Verified: Unassigned trainer Ananya correctly blocked with 403: "${ananyaCheck.data.message}"`);

  // Clean up
  await mongoose.connection.db.collection('users').deleteMany({ mobile: '9876543971' });
  await mongoose.connection.db.collection('healthrecords').deleteMany({ memberId: new mongoose.Types.ObjectId(memberId) });
  await mongoose.connection.db.collection('changerequests').deleteMany({ member: new mongoose.Types.ObjectId(memberId) });
  await mongoose.disconnect();

  console.log("=== B3 TEST PASSED COMPLETELY! ===");
}

testB3().catch(err => {
  console.error("B3 test failed:", err);
  process.exit(1);
});

