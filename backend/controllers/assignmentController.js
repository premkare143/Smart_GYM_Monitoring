const User = require("../models/User");
const TimeSlot = require("../models/TimeSlot");
const ChangeRequest = require("../models/ChangeRequest");
const AssignmentHistory = require("../models/AssignmentHistory");
const WorkoutPlan = require("../models/WorkoutPlan");
const DietPlan = require("../models/DietPlan");
const { asyncHandler, httpError } = require("../helper/utils");
const { autoAssignDietitian } = require("./memberController");
const { createHandoverSnapshot } = require("../helper/handover");

// ── Owner: Change Requests ────────────────────────────────────────────────────

// GET /api/assignments/change-requests — list all (optionally filter by status)
exports.listChangeRequests = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.status && req.query.status !== "all") {
    const s = req.query.status.toLowerCase();
    filter.status = { $in: [s, s.charAt(0).toUpperCase() + s.slice(1)] };
  }
  if (req.query.member) filter.member = req.query.member;
  const requests = await ChangeRequest.find(filter)
    .populate("member", "name surname userId")
    .populate("oldAssignee", "name surname role")
    .populate("newAssignee", "name surname role")
    .populate("decidedBy", "name")
    .sort({ createdAt: -1 });
  res.json({ count: requests.length, requests });
});

// PUT /api/assignments/change-requests/:id/approve
// Body: { newAssigneeId } — owner picks the replacement
exports.approveChangeRequest = asyncHandler(async (req, res) => {
  const cr = await ChangeRequest.findOne({
    _id: req.params.id,
    status: { $in: ["pending", "Pending"] },
  });
  if (!cr) throw httpError(404, "Change request not found or already decided");

  // Handle permission-only requests (personal / health) — unlock for 7 days, no replacement staff needed
  if (cr.type === "personal" || cr.type === "health") {
    const days = 7;
    cr.status = "Approved";
    cr.editUnlocked = true;
    cr.unlockExpiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
    cr.decidedBy = req.user._id;
    cr.decidedAt = new Date();
    cr.decisionNote = req.body.decisionNote || "Approved by owner.";
    await cr.save();
    return res.json({ message: `${cr.type} edit permission approved`, changeRequest: cr });
  }

  const { newAssigneeId } = req.body;
  if (!newAssigneeId) throw httpError(400, "newAssigneeId is required");

  // Validate the new assignee's role matches the request type
  const newPerson = await User.findOne({
    _id: newAssigneeId,
    role: cr.type,
    status: "active",
    isActive: true,
  });
  if (!newPerson)
    throw httpError(400, `No active ${cr.type} found with that ID`);

  const member = await User.findById(cr.member);
  if (!member) throw httpError(404, "Member not found");

  // Archive the old assignment
  const oldPersonId =
    cr.type === "trainer" ? member.assignedTrainer : member.assignedDietitian;

  if (oldPersonId) {
    await AssignmentHistory.create({
      member: member._id,
      role: cr.type,
      person: oldPersonId,
      timeSlot: cr.type === "trainer" ? member.assignedTimeSlot : undefined,
      fromDate: member.createdAt,
      toDate: new Date(),
      reason: `Change request approved: ${cr.reason}`,
      changeRequest: cr._id,
    });
    await createHandoverSnapshot({
      memberId: member._id,
      kind: cr.type,
      fromStaffId: oldPersonId,
      toStaffId: newPerson._id,
      requestId: cr._id,
      reason: `Change request approved: ${cr.reason}`,
    });
  }

  // Mark old plans inactive and reference them on new ones (history preserved)
  if (cr.type === "trainer") {
    const oldPlan = await WorkoutPlan.findOneAndUpdate(
      { member: member._id, isActive: true },
      { isActive: false },
      { new: true },
    );

    // Free the old time slot
    if (member.assignedTimeSlot) {
      await TimeSlot.findByIdAndUpdate(member.assignedTimeSlot, {
        isBooked: false,
        bookedBy: null,
      });
    }

    member.assignedTrainer = newPerson._id;
    member.assignedTimeSlot = null; // member must pick a new slot
    member.assignmentStatus = "pending_trainer";
  } else {
    await DietPlan.findOneAndUpdate(
      { member: member._id, isActive: true },
      { isActive: false },
    );
    member.assignedDietitian = newPerson._id;
    if (member.assignmentStatus !== "pending_trainer")
      member.assignmentStatus = "active";
  }

  await member.save();

  // Settle the change request
  cr.status = "approved";
  cr.newAssignee = newPerson._id;
  cr.decidedBy = req.user._id;
  cr.decidedAt = new Date();
  await cr.save();

  res.json({ changeRequest: cr, member });
});

// PUT /api/assignments/change-requests/:id/reject
// Body: { ownerNote } (optional)
exports.rejectChangeRequest = asyncHandler(async (req, res) => {
  const cr = await ChangeRequest.findOne({
    _id: req.params.id,
    status: { $in: ["pending", "Pending"] },
  });
  if (!cr) throw httpError(404, "Change request not found or already decided");

  cr.status = "rejected";
  cr.ownerNote = req.body.ownerNote || "";
  cr.decidedBy = req.user._id;
  cr.decidedAt = new Date();
  await cr.save();

  res.json({ changeRequest: cr });
});

// ── Owner: Reassignment when trainer/dietitian goes inactive ──────────────────

// GET /api/assignments/suggest-reassignment/:userId
// Suggest a replacement for an inactive trainer or dietitian
exports.suggestReassignment = asyncHandler(async (req, res) => {
  const leavingPerson = await User.findById(req.params.userId);
  if (!leavingPerson) throw httpError(404, "User not found");

  let suggestion = null;

  if (leavingPerson.role === "trainer") {
    // Find members assigned to this trainer with an active time slot
    const affectedMembers = await User.find({
      assignedTrainer: leavingPerson._id,
      role: "member",
    }).populate("assignedTimeSlot");

    // For each affected member, suggest trainer with fewest members + same shift availability
    const suggestions = await Promise.all(
      affectedMembers.map(async (m) => {
        const shift = m.assignedTimeSlot?.shift;
        const slotCandidates = await TimeSlot.find({
          isBooked: false,
          isActive: true,
          ...(shift ? { shift } : {}),
        }).populate("trainer");

        // Group by trainer, count their current members
        const trainerCounts = {};
        for (const s of slotCandidates) {
          if (!s.trainer || s.trainer._id.equals(leavingPerson._id)) continue;
          const t = s.trainer._id.toString();
          if (!trainerCounts[t]) trainerCounts[t] = { trainer: s.trainer, count: 0 };
          trainerCounts[t].count++;
        }
        const sorted = Object.values(trainerCounts).sort(
          (a, b) => a.count - b.count,
        );
        return {
          member: { _id: m._id, name: m.name, surname: m.surname },
          suggestedTrainer: sorted[0]?.trainer || null,
        };
      }),
    );
    suggestion = suggestions;
  } else if (leavingPerson.role === "dietitian") {
    const affectedMembers = await User.find({
      assignedDietitian: leavingPerson._id,
      role: "member",
    });
    const shift = leavingPerson.shift;
    const shiftMatch = shift === "morning" ? ["morning", "both"] : ["evening", "both"];
    const candidates = await User.find({
      role: "dietitian",
      status: "active",
      isActive: true,
      _id: { $ne: leavingPerson._id },
      shift: { $in: shiftMatch },
    });
    const counts = await Promise.all(
      candidates.map(async (d) => ({
        dietitian: d,
        count: await User.countDocuments({
          assignedDietitian: d._id,
          role: "member",
          assignmentStatus: "active",
        }),
      })),
    );
    counts.sort((a, b) => a.count - b.count);
    const suggested = counts[0]?.dietitian || null;
    suggestion = affectedMembers.map((m) => ({
      member: { _id: m._id, name: m.name, surname: m.surname },
      suggestedDietitian: suggested,
    }));
  }

  res.json({ suggestion });
});

// POST /api/assignments/confirm-reassignment
// Owner confirms a reassignment after a trainer/dietitian went inactive.
// Body: { memberId, newAssigneeId, role: "trainer"|"dietitian", [timeSlotId for trainer] }
exports.confirmReassignment = asyncHandler(async (req, res) => {
  const { memberId, newAssigneeId, role, timeSlotId } = req.body;
  if (!memberId || !newAssigneeId || !role)
    throw httpError(400, "memberId, newAssigneeId and role are required");

  const member = await User.findOne({ _id: memberId, role: "member" });
  if (!member) throw httpError(404, "Member not found");

  const newPerson = await User.findOne({
    _id: newAssigneeId,
    role,
    status: "active",
    isActive: true,
  });
  if (!newPerson) throw httpError(404, `Active ${role} not found`);

  const oldPersonId =
    role === "trainer" ? member.assignedTrainer : member.assignedDietitian;

  if (oldPersonId) {
    await AssignmentHistory.create({
      member: member._id,
      role,
      person: oldPersonId,
      timeSlot: role === "trainer" ? member.assignedTimeSlot : undefined,
      fromDate: member.createdAt,
      toDate: new Date(),
      reason: `${role} left the gym — reassigned by owner`,
    });
    await createHandoverSnapshot({
      memberId: member._id,
      kind: role,
      fromStaffId: oldPersonId,
      toStaffId: newPerson._id,
      reason: `${role} left the gym — reassigned by owner`,
    });
  }

  if (role === "trainer") {
    if (!timeSlotId) throw httpError(400, "timeSlotId is required for trainer reassignment");

    // Free old slot
    if (member.assignedTimeSlot) {
      await TimeSlot.findByIdAndUpdate(member.assignedTimeSlot, {
        isBooked: false,
        bookedBy: null,
      });
    }
    // Book new slot
    const newSlot = await TimeSlot.findOneAndUpdate(
      { _id: timeSlotId, trainer: newAssigneeId, isBooked: false, isActive: true },
      { isBooked: true, bookedBy: member._id },
      { new: true },
    );
    if (!newSlot) throw httpError(409, "Chosen slot is no longer available");

    await WorkoutPlan.findOneAndUpdate(
      { member: member._id, isActive: true },
      { isActive: false },
    );

    member.assignedTrainer = newPerson._id;
    member.assignedTimeSlot = newSlot._id;
  } else {
    await DietPlan.findOneAndUpdate(
      { member: member._id, isActive: true },
      { isActive: false },
    );
    member.assignedDietitian = newPerson._id;
  }

  member.assignmentStatus =
    member.assignedTrainer && member.assignedDietitian ? "active" : "pending_dietitian";
  await member.save();

  res.json({ member });
});

// GET /api/assignments/history/:memberId
exports.getMemberHistory = asyncHandler(async (req, res) => {
  const history = await AssignmentHistory.find({ member: req.params.memberId })
    .populate("person", "name surname role")
    .populate("timeSlot")
    .populate("changeRequest")
    .sort({ fromDate: -1 });
  res.json({ count: history.length, history });
});
