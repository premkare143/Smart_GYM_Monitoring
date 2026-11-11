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

async function runTest() {
  console.log("=== Testing B1: Member Isolation and Password Flow ===");

  // 1. Login as owner to create members
  const ownerLogin = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/auth/login',
    method: 'POST',
    headers: { 'Content-Type': 'application/json' }
  }, { userId: 'owner', password: 'Owner@123' });

  if (ownerLogin.status !== 200) {
    throw new Error(`Owner login failed: ${JSON.stringify(ownerLogin.data)}`);
  }
  const ownerToken = ownerLogin.data.token;
  console.log("1. Owner logged in successfully.");

  // Clean up any test members with mobile 9876543991 and 9876543992 if they already exist
  const mongoose = require('../backend/node_modules/mongoose');
  await mongoose.connect('mongodb://127.0.0.1:27017/smart_gym');
  await mongoose.connection.db.collection('users').deleteMany({ mobile: { $in: ['9876543991', '9876543992'] } });

  // 2. Create Member X
  const createX = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/owner/users',
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${ownerToken}` }
  }, {
    role: 'member',
    name: 'TestX',
    surname: 'UserX',
    mobile: '9876543991',
    gender: 'male'
  });

  if (createX.status !== 201) throw new Error(`Create X failed: ${JSON.stringify(createX.data)}`);
  const passX = createX.data.password;
  console.log("2. Created Member X with mobile 9876543991, temp pass received.");

  // 3. Login as X with temporary password
  const loginX = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/auth/login',
    method: 'POST',
    headers: { 'Content-Type': 'application/json' }
  }, { userId: '9876543991', password: passX });

  if (loginX.status !== 200) throw new Error(`Login X failed: ${JSON.stringify(loginX.data)}`);
  const tokenX = loginX.data.token;
  if (!loginX.data.user.isTemporaryPassword) throw new Error("Expected isTemporaryPassword to be true for new member X");
  console.log("3. Member X logged in, confirmed isTemporaryPassword: true.");

  // 4. Member X changes password to MemberX@123
  const changePassX = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/member/change-password',
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${tokenX}` }
  }, { currentPassword: passX, newPassword: 'MemberX@123' });

  if (changePassX.status !== 200) throw new Error(`Change pass X failed: ${JSON.stringify(changePassX.data)}`);
  console.log("4. Member X changed password to MemberX@123 successfully.");

  // 5. Member X fills and submits profile
  const submitProfileX = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/member/me/submit',
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${tokenX}` }
  }, {
    height: 180,
    weight: 75,
    fitnessLevel: 'intermediate',
    fitnessGoal: 'muscle_building',
    workoutExperience: '1_to_3_years',
    injuries: 'None',
    dietPreference: 'vegetarian'
  });

  if (submitProfileX.status !== 200) throw new Error(`Submit profile X failed: ${JSON.stringify(submitProfileX.data)}`);
  console.log("5. Member X submitted full profile (height 180, weight 75, goal muscle_building).");

  // 6. Create Member Y
  const createY = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/owner/users',
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${ownerToken}` }
  }, {
    role: 'member',
    name: 'TestY',
    surname: 'UserY',
    mobile: '9876543992',
    gender: 'female'
  });

  if (createY.status !== 201) throw new Error(`Create Y failed: ${JSON.stringify(createY.data)}`);
  const passY = createY.data.password;
  console.log("6. Created Member Y with mobile 9876543992.");

  // 7. Login as Member Y
  const loginY = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/auth/login',
    method: 'POST',
    headers: { 'Content-Type': 'application/json' }
  }, { userId: '9876543992', password: passY });

  if (loginY.status !== 200) throw new Error(`Login Y failed: ${JSON.stringify(loginY.data)}`);
  const tokenY = loginY.data.token;
  console.log("7. Member Y logged in successfully.");

  // 8. Fetch Member Y profile -> MUST NOT have any of Member X's data!
  const profileY = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/member/me',
    method: 'GET',
    headers: { 'Authorization': `Bearer ${tokenY}` }
  });

  const memberYData = profileY.data.member;
  if (memberYData.profileSubmitted === true) throw new Error("FAIL: Member Y has profileSubmitted == true!");
  if (memberYData.height || memberYData.weight || memberYData.fitnessGoal) {
    throw new Error(`FAIL: Member Y has data from X! height: ${memberYData.height}, weight: ${memberYData.weight}, goal: ${memberYData.fitnessGoal}`);
  }
  if (memberYData.name !== 'TestY' || memberYData.mobile !== '9876543992') {
    throw new Error(`FAIL: Member Y name/mobile mismatch! Got: ${memberYData.name}, ${memberYData.mobile}`);
  }
  console.log("8. Verified: Member Y starts with completely clean profile (no health data, profileSubmitted=false, name=TestY).");

  // 9. Fetch Member X profile -> X's data is intact
  const profileX = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/member/me',
    method: 'GET',
    headers: { 'Authorization': `Bearer ${tokenX}` }
  });
  const memberXData = profileX.data.member;
  if (memberXData.height !== 180 || memberXData.weight !== 75 || memberXData.fitnessGoal !== 'muscle_building') {
    throw new Error("FAIL: Member X's data was modified or corrupted!");
  }
  console.log("9. Verified: Member X's data remains fully intact.");

  // Clean up test members
  await mongoose.connection.db.collection('users').deleteMany({ mobile: { $in: ['9876543991', '9876543992'] } });
  await mongoose.disconnect();

  console.log("=== B1 TEST PASSED COMPLETELY! ===");
}

runTest().catch(err => {
  console.error("Test failed:", err);
  process.exit(1);
});
