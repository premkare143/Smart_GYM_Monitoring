const mongoose = require('../backend/node_modules/mongoose');

async function cleanStaleBookings() {
  const isApply = process.argv.includes('--apply');
  console.log(`=== Clean Stale Bookings (${isApply ? 'APPLY MODE' : 'DRY RUN'}) ===`);

  const uri = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/smart_gym";
  await mongoose.connect(uri);

  const TimeSlot = mongoose.connection.db.collection('timeslots');
  const User = mongoose.connection.db.collection('users');

  const bookedSlots = await TimeSlot.find({ isBooked: true }).toArray();
  console.log(`Total currently booked slots: ${bookedSlots.length}`);

  const staleSlots = [];

  for (const slot of bookedSlots) {
    if (!slot.bookedBy) {
      staleSlots.push({ slot, reason: 'isBooked=true but bookedBy is null' });
      continue;
    }
    const member = await User.findOne({ _id: slot.bookedBy });
    if (!member) {
      staleSlots.push({ slot, reason: `bookedBy user ${slot.bookedBy} does not exist` });
      continue;
    }
    if (member.role !== 'member') {
      staleSlots.push({ slot, reason: `bookedBy user ${slot.bookedBy} is not a member (role: ${member.role})` });
      continue;
    }
    if (!member.assignedTimeSlot || !member.assignedTimeSlot.equals(slot._id)) {
      staleSlots.push({ slot, reason: `member ${member.name} (${member.userId}) assignedTimeSlot (${member.assignedTimeSlot}) does not match this slot (${slot._id})` });
      continue;
    }
  }

  console.log(`Identified ${staleSlots.length} stale / orphaned bookings:`);
  staleSlots.forEach((item, idx) => {
    console.log(`  [${idx + 1}] Slot ID: ${item.slot._id}, Trainer: ${item.slot.trainer}, Day: ${item.slot.day} ${item.slot.startTime}-${item.slot.endTime} -> Reason: ${item.reason}`);
  });

  if (staleSlots.length > 0) {
    if (isApply) {
      const idsToClean = staleSlots.map(s => s.slot._id);
      const res = await TimeSlot.updateMany(
        { _id: { $in: idsToClean } },
        { $set: { isBooked: false, bookedBy: null } }
      );
      console.log(`Successfully cleaned ${res.modifiedCount} stale slots!`);
    } else {
      console.log(`[DRY RUN] No changes applied. Run with --apply to clean these stale slots.`);
    }
  } else {
    console.log(`All bookings are healthy. No stale slots detected.`);
  }

  await mongoose.disconnect();
}

cleanStaleBookings().catch(err => {
  console.error("Clean stale bookings error:", err);
  process.exit(1);
});

