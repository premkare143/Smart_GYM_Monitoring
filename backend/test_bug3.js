require("dotenv").config({ path: __dirname + "/.env" });
const mongoose = require("mongoose");
const connectDB = require("./database");
const User = require("./models/User");
const TimeSlot = require("./models/TimeSlot");
const { selectTrainer, updateProfile } = require("./controllers/memberController");

async function runBug3Test() {
  await connectDB();
  console.log("Connected to MongoDB for Bug 3 test.");

  const trainer = await User.findOne({ role: "trainer", name: "Vikram" });
  if (!trainer) throw new Error("Trainer Vikram not found");

  const slots = await TimeSlot.find({ trainer: trainer._id, isBooked: false }).limit(3);
  if (slots.length < 3) throw new Error("Need at least 3 slots for testing");

  const [slotA, slotB, slotC] = slots;
  console.log(`Slot A: ${slotA.day} ${slotA.startTime} (${slotA._id})`);
  console.log(`Slot B: ${slotB.day} ${slotB.startTime} (${slotB._id})`);
  console.log(`Slot C: ${slotC.day} ${slotC.startTime} (${slotC._id})`);

  // Clean test members
  await User.deleteMany({ userId: { $in: ["test_m1", "test_m2", "test_m3"] } });
  const m1 = await User.create({ userId: "test_m1", password: "Password@123", role: "member", name: "Test M1", mobile: "8888800001" });
  const m2 = await User.create({ userId: "test_m2", password: "Password@123", role: "member", name: "Test M2", mobile: "8888800002" });
  const m3 = await User.create({ userId: "test_m3", password: "Password@123", role: "member", name: "Test M3", mobile: "8888800003" });

  const mockRes = () => {
    const res = {
      statusCode: 200,
      status(code) { this.statusCode = code; return this; },
      json(data) { this.data = data; return this; },
    };
    return res;
  };

  // Step 1: Member 1 selects Trainer Vikram + Slot A -> SUCCEEDS
  console.log("\n--- TEST 1: Member 1 books Slot A with Trainer Vikram ---");
  const res1 = mockRes();
  await selectTrainer({ user: m1, body: { trainerId: trainer._id.toString(), timeSlotId: slotA._id.toString() } }, res1);
  console.log("Status:", res1.statusCode, "Assigned Trainer:", res1.data.member.assignedTrainer.name, "Slot:", res1.data.member.assignedTimeSlot._id);
  if (res1.statusCode !== 200) throw new Error("Test 1 failed");

  // Step 2: Member 2 selects SAME Trainer Vikram + Slot B -> SUCCEEDS (One trainer CAN have multiple members)
  console.log("\n--- TEST 2: Member 2 books Slot B with SAME Trainer Vikram ---");
  const res2 = mockRes();
  await selectTrainer({ user: m2, body: { trainerId: trainer._id.toString(), timeSlotId: slotB._id.toString() } }, res2);
  console.log("Status:", res2.statusCode, "Assigned Trainer:", res2.data.member.assignedTrainer.name, "Slot:", res2.data.member.assignedTimeSlot._id);
  if (res2.statusCode !== 200) throw new Error("Test 2 failed");

  // Step 3: Member 3 tries to book Slot A with Trainer Vikram -> REJECTED WITH 409
  console.log("\n--- TEST 3: Member 3 tries to book already-booked Slot A ---");
  let errorCaught = null;
  try {
    const res3 = mockRes();
    await selectTrainer({ user: m3, body: { trainerId: trainer._id.toString(), timeSlotId: slotA._id.toString() } }, res3);
  } catch (err) {
    errorCaught = err;
    console.log("Caught expected conflict error:", err.status, err.message);
  }
  if (!errorCaught || errorCaught.status !== 409) throw new Error("Test 3 failed: Double booking was NOT rejected with 409");

  // Step 4: Member 1 changes from Slot A to Slot C -> Slot A must be freed!
  console.log("\n--- TEST 4: Member 1 changes from Slot A to Slot C (Slot A must be released) ---");
  const res4 = mockRes();
  await updateProfile({ user: m1, body: { timeSlotId: slotC._id.toString() } }, res4);
  console.log("Status:", res4.statusCode, "Member 1 New Slot:", res4.data.member.assignedTimeSlot._id);

  // Check Slot A in DB: isBooked must be false
  const updatedSlotA = await TimeSlot.findById(slotA._id);
  console.log("Slot A isBooked after Member 1 changed:", updatedSlotA.isBooked, "bookedBy:", updatedSlotA.bookedBy);
  if (updatedSlotA.isBooked) throw new Error("Test 4 failed: Slot A was NOT released when member changed slots!");

  // Step 5: Now Member 3 books Slot A -> SUCCEEDS because Slot A was freed!
  console.log("\n--- TEST 5: Member 3 can now book Slot A (now that it is freed) ---");
  const res5 = mockRes();
  await selectTrainer({ user: m3, body: { trainerId: trainer._id.toString(), timeSlotId: slotA._id.toString() } }, res5);
  console.log("Status:", res5.statusCode, "Member 3 Slot:", res5.data.member.assignedTimeSlot._id);
  if (res5.statusCode !== 200) throw new Error("Test 5 failed");

  // Cleanup test members and restore slots
  await TimeSlot.updateMany({ _id: { $in: [slotA._id, slotB._id, slotC._id] } }, { isBooked: false, bookedBy: null });
  await User.deleteMany({ userId: { $in: ["test_m1", "test_m2", "test_m3"] } });
  console.log("\n🎉 ALL BUG 3 TESTS PASSED PERFECTLY!");
  process.exit(0);
}

runBug3Test().catch((err) => {
  console.error("Test failed:", err);
  process.exit(1);
});

