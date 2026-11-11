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

async function testC3() {
  console.log("=== Testing C3: Slot Booking and Concurrency Conflict Checks ===");

  // 1. Login as owner to create 2 test members
  const ownerLogin = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/auth/login',
    method: 'POST',
    headers: { 'Content-Type': 'application/json' }
  }, { userId: 'owner', password: 'Owner@123' });
  const ownerToken = ownerLogin.data.token;

  const mongoose = require('../backend/node_modules/mongoose');
  await mongoose.connect('mongodb://127.0.0.1:27017/smart_gym');
  await mongoose.connection.db.collection('users').deleteMany({ mobile: { $in: ['9876543981', '9876543982'] } });

  // Get Vikram Rathore trainer ID
  const trainer = await mongoose.connection.db.collection('users').findOne({ mobile: '9876543210' });
  if (!trainer) throw new Error("Trainer Vikram not found");
  const trainerId = trainer._id.toString();

  // Reset any booked slots for Vikram to ensure clean test state
  await mongoose.connection.db.collection('timeslots').updateMany(
    { trainer: trainer._id },
    { $set: { isBooked: false, bookedBy: null } }
  );

  // Fetch 3 available slots for Vikram
  const slots = await mongoose.connection.db.collection('timeslots').find({ trainer: trainer._id }).limit(3).toArray();
  if (slots.length < 3) throw new Error("Need at least 3 slots for Vikram to test");
  const slot1Id = slots[0]._id.toString();
  const slot2Id = slots[1]._id.toString();
  const slot3Id = slots[2]._id.toString();

  // Create Member 1 and Member 2
  const m1Res = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/owner/users',
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${ownerToken}` }
  }, { role: 'member', name: 'SlotM1', surname: 'Test', mobile: '9876543981', gender: 'male' });

  const m2Res = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/owner/users',
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${ownerToken}` }
  }, { role: 'member', name: 'SlotM2', surname: 'Test', mobile: '9876543982', gender: 'female' });

  const l1 = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/auth/login',
    method: 'POST',
    headers: { 'Content-Type': 'application/json' }
  }, { userId: '9876543981', password: m1Res.data.password });
  const t1 = l1.data.token;

  const l2 = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/auth/login',
    method: 'POST',
    headers: { 'Content-Type': 'application/json' }
  }, { userId: '9876543982', password: m2Res.data.password });
  const t2 = l2.data.token;

  console.log("1. Created and logged in 2 test members.");

  // Test A: Two members book two DIFFERENT slots with the SAME trainer -> BOTH SUCCEED
  const b1 = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/member/select-trainer',
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${t1}` }
  }, { trainerId, timeSlotId: slot1Id });

  const b2 = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/member/select-trainer',
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${t2}` }
  }, { trainerId, timeSlotId: slot2Id });

  if (b1.status !== 200 || b2.status !== 200) {
    throw new Error(`Test A failed: b1 status=${b1.status}, b2 status=${b2.status}`);
  }
  console.log("2. Verified: Two different members booked two different slots with Vikram (both succeeded).");

  // Test B: Member 2 attempts to book slot 1 which is already booked by Member 1 -> REJECTED 409
  const b3 = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/member/select-trainer',
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${t2}` }
  }, { trainerId, timeSlotId: slot1Id });

  if (b3.status !== 409) {
    throw new Error(`Test B failed: Expected 409 Conflict, got ${b3.status}: ${JSON.stringify(b3.data)}`);
  }
  console.log(`3. Verified: Third booking attempt for already-booked slot correctly rejected: "${b3.data.message}"`);

  // Test C: Concurrency test - Two simultaneous requests for slot 3 -> EXACTLY ONE WINS
  const [res1, res2] = await Promise.all([
    request({
      hostname: 'localhost',
      port: 5000,
      path: '/api/member/select-trainer',
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${t1}` }
    }, { trainerId, timeSlotId: slot3Id }),
    request({
      hostname: 'localhost',
      port: 5000,
      path: '/api/member/select-trainer',
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${t2}` }
    }, { trainerId, timeSlotId: slot3Id })
  ]);

  const successCount = (res1.status === 200 ? 1 : 0) + (res2.status === 200 ? 1 : 0);
  const conflictCount = (res1.status === 409 ? 1 : 0) + (res2.status === 409 ? 1 : 0);

  if (successCount !== 1 || conflictCount !== 1) {
    throw new Error(`Test C concurrency failed! successCount=${successCount}, conflictCount=${conflictCount}. res1=${res1.status}, res2=${res2.status}`);
  }
  console.log("4. Verified: Simultaneous requests for same slot resulted in EXACTLY ONE SUCCESS and ONE 409 REJECTION.");

  // Clean up
  await mongoose.connection.db.collection('users').deleteMany({ mobile: { $in: ['9876543981', '9876543982'] } });
  await mongoose.connection.db.collection('timeslots').updateMany(
    { trainer: trainer._id },
    { $set: { isBooked: false, bookedBy: null } }
  );
  await mongoose.disconnect();

  console.log("=== C3 TEST PASSED COMPLETELY! ===");
}

testC3().catch(err => {
  console.error("C3 test failed:", err);
  process.exit(1);
});
