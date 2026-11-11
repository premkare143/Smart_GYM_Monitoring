const User = require("../models/User");
const HealthRecord = require("../models/HealthRecord");
const AssignmentHistory = require("../models/AssignmentHistory");
const { asyncHandler, httpError, pick } = require("../helper/utils");

// Fields a trainer/dietitian may edit on their own profile
const SELF_FIELDS = [
  "name",
  "surname",
  "email",
  "gender",
  "dob",
  "address",
  "qualification",
  "specialization",
  "experience",
  "experienceDetails",
  "availability",
];

exports.getProfile = (req, res) => res.json({ user: req.user });

exports.updateProfile = asyncHandler(async (req, res) => {
  if (req.user.profileLocked) {
    throw httpError(
      403,
      "Your profile has been finalized. Any further changes require permission or an unlock from the Gym Owner.",
    );
  }

  req.user.set(pick(req.body, SELF_FIELDS));
  // Lock profile after the first update
  req.user.profileLocked = true;
  await req.user.save();
  res.json({ user: req.user, message: "Profile updated and finalized. Further edits require Owner permission." });
});

exports.changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword || newPassword.length < 6)
    throw httpError(
      400,
      "currentPassword and newPassword (min 6 characters) are required",
    );
  const user = await User.findById(req.user._id).select("+password");
  if (!(await user.matchPassword(currentPassword)))
    throw httpError(401, "Current password is incorrect");
  user.password = newPassword;
  await user.save();
  res.json({ message: "Password changed" });
});

// Members assigned to the logged-in trainer or dietitian (strictly own members)
exports.assignedMembers = asyncHandler(async (req, res) => {
  const field =
    req.user.role === "trainer" ? "assignedTrainer" : "assignedDietitian";

  const members = await User.find({
    role: "member",
    [field]: req.user._id,
  })
    .populate("assignedTimeSlot")
    .sort({ name: 1 });

  // Calculate age and BMI for each member to power trainer insights
  const membersWithMetrics = members.map((m) => {
    const doc = m.toObject();
    if (doc.dob) {
      const birth = new Date(doc.dob);
      const diff = Date.now() - birth.getTime();
      doc.age = Math.floor(diff / (365.25 * 24 * 60 * 60 * 1000));
    }
    if (doc.height && doc.weight) {
      const hM = doc.height / 100;
      doc.bmi = Number((doc.weight / (hM * hM)).toFixed(1));
    }
    return doc;
  });

  res.json({ count: membersWithMetrics.length, members: membersWithMetrics });
});

// GET /api/staff/members/:id/health — assigned trainer/dietitian views member health
exports.getMemberHealth = asyncHandler(async (req, res) => {
  const member = await User.findById(req.params.id);
  if (!member || member.role !== "member") throw httpError(404, "Member not found");

  const isAssigned =
    (req.user.role === "trainer" && member.assignedTrainer && member.assignedTrainer.equals(req.user._id)) ||
    (req.user.role === "dietitian" && member.assignedDietitian && member.assignedDietitian.equals(req.user._id));

  let wasPreviouslyAssigned = false;
  if (!isAssigned) {
    const history = await AssignmentHistory.findOne({
      member: member._id,
      role: req.user.role,
      person: req.user._id,
    });
    if (history) wasPreviouslyAssigned = true;
  }

  if (!isAssigned && !wasPreviouslyAssigned) {
    throw httpError(403, "Access denied. You can only view health history for your assigned members.");
  }

  const currentRecord = await HealthRecord.findOne({ memberId: member._id, isCurrent: true });
  const history = await HealthRecord.find({ memberId: member._id }).sort({ version: -1 });

  res.json({ currentRecord, history });
});
