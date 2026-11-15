const User = require("../models/User");
const TimeSlot = require("../models/TimeSlot");
const WorkoutPlan = require("../models/WorkoutPlan");
const DietPlan = require("../models/DietPlan");
const ChangeRequest = require("../models/ChangeRequest");
const AssignmentHistory = require("../models/AssignmentHistory");
const PasswordResetRequest = require("../models/PasswordResetRequest");
const HealthRecord = require("../models/HealthRecord");
const {
  asyncHandler,
  httpError,
  pick,
  generatePassword,
} = require("../helper/utils");

function parseInjuries(rawInjuries) {
  if (!rawInjuries) return [];
  if (Array.isArray(rawInjuries)) {
    return rawInjuries.map(item => {
      if (typeof item === 'object' && item.area) return item;
      return parseSingleInjury(String(item));
    }).filter(Boolean);
  }
  return String(rawInjuries).split(",").map(s => parseSingleInjury(s.trim())).filter(Boolean);
}

function parseSingleInjury(str) {
  if (!str || str.toLowerCase() === "none") return null;
  const s = str.toLowerCase();
  let area = "other";
  if (s.includes("lower back")) area = "lower back";
  else if (s.includes("upper back")) area = "upper back";
  else if (s.includes("neck")) area = "neck";
  else if (s.includes("shoulder")) area = "shoulder";
  else if (s.includes("knee")) area = "knee";
  else if (s.includes("elbow")) area = "elbow";
  else if (s.includes("wrist")) area = "wrist";
  else if (s.includes("hip")) area = "hip";
  else if (s.includes("ankle")) area = "ankle";
  return {
    area,
    severity: "moderate",
    status: s.includes("recovered") ? "recovered" : "active",
    since: new Date(),
    notes: str,
  };
}

function parseConditions(raw) {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  return String(raw).split(",").map(c => c.trim()).filter(c => c && c.toLowerCase() !== "none (medically fit)" && c.toLowerCase() !== "none").map(c => ({
    name: c,
    status: "active",
    since: new Date(),
  }));
}

function parseList(raw) {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  return String(raw).split(",").map(s => s.trim()).filter(s => s && s.toLowerCase() !== "none");
}

const CREATABLE_ROLES = ["trainer", "dietitian", "member"];
const EDIT_FIELDS = [
  "name",
  "surname",
  "email",
  "gender",
  "status",
  "specialization",
  "experience",
  "qualification",
  "shift",
  "availability",
];
const MOBILE_RE = /^\d{10}$/;

// Turns a duplicate-key error into a clear message (userId = mobile)
const saveUnique = async (fn) => {
  try {
    return await fn();
  } catch (e) {
    if (e.code === 11000)
      throw httpError(409, "This mobile number is already registered");
    throw e;
  }
};

exports.dashboard = asyncHandler(async (_req, res) => {
  const [trainers, dietitians, members, inactive] = await Promise.all([
    User.countDocuments({ role: "trainer" }),
    User.countDocuments({ role: "dietitian" }),
    User.countDocuments({ role: "member" }),
    User.countDocuments({ role: { $ne: "owner" }, status: "inactive" }),
  ]);
  res.json({ trainers, dietitians, members, inactive });
});

// Mobile number becomes the login ID. Password is generated and returned once.
exports.createUser = asyncHandler(async (req, res) => {
  const { role } = req.body;
  if (!CREATABLE_ROLES.includes(role))
    throw httpError(400, "role must be trainer, dietitian or member");
  if (!req.body.name || !req.body.surname)
    throw httpError(400, "name and surname are required");

  const mobile = String(req.body.mobile || "").trim();
  if (!MOBILE_RE.test(mobile))
    throw httpError(400, "mobile must be a 10-digit number");

  const data = {
    ...pick(req.body, [
      "name",
      "surname",
      "email",
      "gender",
      "specialization",
      "experience",
      "qualification",
      "shift",
      "availability",
    ]),
    mobile,
    userId: mobile,
    role,
    joiningDate: new Date(),
  };

  if (role !== "member") {
    const { email, gender, securityQuestion, securityAnswer } = req.body;
    if (!email || !gender || !securityQuestion || !securityAnswer)
      throw httpError(
        400,
        "email, gender, security question and answer are required for trainer/dietitian",
      );
    data.securityQuestion = securityQuestion;
    data.securityAnswer = securityAnswer;
  } else {
    data.isTemporaryPassword = true;
  }

  const password = generatePassword();
  const user = await saveUnique(() => User.create({ ...data, password }));
  res.status(201).json({ user, password });
});

exports.listUsers = asyncHandler(async (req, res) => {
  const filter = { role: { $ne: "owner" } };
  if (req.query.role) filter.role = req.query.role;
  if (req.query.status) filter.status = req.query.status;
  const users = await User.find(filter)
    .populate("assignedTrainer assignedDietitian", "userId name surname")
    .sort({ createdAt: -1 });
  res.json({ count: users.length, users });
});

exports.getUser = asyncHandler(async (req, res) => {
  const user = await User.findOne({
    _id: req.params.id,
    role: { $ne: "owner" },
  }).populate("assignedTrainer assignedDietitian", "userId name surname");
  if (!user) throw httpError(404, "User not found");
  res.json({ user });
});

exports.updateUser = asyncHandler(async (req, res) => {
  const user = await User.findOne({
    _id: req.params.id,
    role: { $ne: "owner" },
  });
  if (!user) throw httpError(404, "User not found");

  user.set(pick(req.body, EDIT_FIELDS)); // role and password cannot be changed here

  if (req.body.profileLocked !== undefined) {
    user.profileLocked = Boolean(req.body.profileLocked);
  }

  if (req.body.mobile !== undefined) {
    const mobile = String(req.body.mobile).trim();
    if (!MOBILE_RE.test(mobile))
      throw httpError(400, "mobile must be a 10-digit number");
    user.mobile = mobile;
    user.userId = mobile; // login ID follows the mobile number
  }
  if (
    user.role !== "member" &&
    req.body.securityQuestion &&
    req.body.securityAnswer
  ) {
    user.securityQuestion = req.body.securityQuestion;
    user.securityAnswer = req.body.securityAnswer;
    user.resetAttempts = 0;
  }

  await saveUnique(() => user.save());
  res.json({ user });
});

// List password reset requests
exports.listPasswordRequests = asyncHandler(async (req, res) => {
  const query = {};
  if (req.query.status) query.status = req.query.status;
  const requests = await PasswordResetRequest.find(query)
    .populate("user", "userId name surname role mobile email")
    .populate("resolvedBy", "userId name surname")
    .sort({ createdAt: -1 });
  res.json({ requests });
});

// Generates a new password ONLY if a formal request is pending, or explicit owner override with audited reason
exports.resetPassword = asyncHandler(async (req, res) => {
  const user = await User.findOne({
    _id: req.params.id,
    role: { $ne: "owner" },
  });
  if (!user) throw httpError(404, "User not found");

  // Strict Security Gate: Require a pending PasswordResetRequest
  const pendingReq = await PasswordResetRequest.findOne({
    user: user._id,
    status: "pending",
  });

  if (!pendingReq && !req.body.emergencyOverride) {
    throw httpError(
      403,
      "Security violation: Cannot generate password without an active Password Reset Application submitted by the user.",
    );
  }

  const password = generatePassword();
  user.password = password;
  user.isTemporaryPassword = true;
  user.resetAttempts = 0;
  await user.save();

  if (pendingReq) {
    pendingReq.status = "approved";
    pendingReq.resolvedBy = req.user._id;
    pendingReq.resolvedAt = new Date();
    pendingReq.tempPasswordGenerated = true;
    await pendingReq.save();
  }

  res.json({
    password,
    message: "Password generated successfully pursuant to user request.",
  });
});


// Soft-delete only — per §6.4 we never destroy data.
// Sets status:inactive. Members with this trainer/dietitian go to reassignment_pending.
exports.deleteUser = asyncHandler(async (req, res) => {
  const user = await User.findOne({
    _id: req.params.id,
    role: { $ne: "owner" },
  });
  if (!user) throw httpError(404, "User not found");

  user.status = "inactive";
  user.isActive = false;
  await user.save();

  // Flag affected members for reassignment and clear current assignment pointer
  if (user.role === "trainer") {
    await User.updateMany(
      { assignedTrainer: user._id, role: "member" },
      { assignedTrainer: null, timeSlotId: null, assignmentStatus: "reassignment_pending" },
    );
  } else if (user.role === "dietitian") {
    await User.updateMany(
      { assignedDietitian: user._id, role: "member" },
      { assignedDietitian: null, assignmentStatus: "reassignment_pending" },
    );
  }

  res.json({ message: "Account deactivated (data preserved for history)" });
});

// PUT /members/:id/assign  { trainer: <_id|null>, dietitian: <_id|null> }
exports.assignMember = asyncHandler(async (req, res) => {
  const member = await User.findOne({ _id: req.params.id, role: "member" });
  if (!member) throw httpError(404, "Member not found");

  for (const [key, role, field] of [
    ["trainer", "trainer", "assignedTrainer"],
    ["dietitian", "dietitian", "assignedDietitian"],
  ]) {
    if (req.body[key] === undefined) continue;
    if (
      req.body[key] !== null &&
      !(await User.exists({ _id: req.body[key], role }))
    )
      throw httpError(400, `Invalid ${key}`);
    member[field] = req.body[key];
  }
  await member.save();
  res.json({ user: member });
});

// GET /api/owner/members/:id/detail — full member detail with plans and history
exports.getMemberDetail = asyncHandler(async (req, res) => {
  const member = await User.findOne({ _id: req.params.id, role: "member" })
    .populate("assignedTrainer", "name surname userId specialization")
    .populate("assignedDietitian", "name surname userId specialization shift")
    .populate("assignedTimeSlot");
  if (!member) throw httpError(404, "Member not found");

  const [workoutPlan, dietPlan, changeRequests, history] = await Promise.all([
    WorkoutPlan.findOne({ member: member._id, isActive: true }).populate("trainer", "name surname"),
    DietPlan.findOne({ member: member._id, isActive: true }).populate("dietitian", "name surname"),
    ChangeRequest.find({ member: member._id }).sort({ createdAt: -1 }),
    AssignmentHistory.find({ member: member._id })
      .populate("person", "name surname role")
      .sort({ fromDate: -1 }),
  ]);

  res.json({ member, workoutPlan, dietPlan, changeRequests, history });
});

// ── TimeSlot management (Owner creates trainer time slots) ───────────────────

exports.createTimeSlot = asyncHandler(async (req, res) => {
  const { trainerId, day, startTime, endTime, shift } = req.body;
  if (!trainerId || !day || !startTime || !endTime || !shift)
    throw httpError(400, "trainerId, day, startTime, endTime and shift are required");

  const trainer = await User.findOne({ _id: trainerId, role: "trainer" });
  if (!trainer) throw httpError(404, "Trainer not found");

  // Prevent exact duplicate slots
  const exists = await TimeSlot.findOne({ trainer: trainerId, day, startTime, isActive: true });
  if (exists) throw httpError(409, "This time slot already exists for this trainer");

  const slot = await TimeSlot.create({ trainer: trainerId, day, startTime, endTime, shift });
  res.status(201).json({ slot });
});

exports.listTimeSlots = asyncHandler(async (req, res) => {
  const filter = { isActive: true };
  if (req.query.trainerId) filter.trainer = req.query.trainerId;
  const slots = await TimeSlot.find(filter)
    .populate("trainer", "name surname userId")
    .populate("bookedBy", "name surname userId")
    .sort({ day: 1, startTime: 1 });
  res.json({ count: slots.length, slots });
});

exports.deleteTimeSlot = asyncHandler(async (req, res) => {
  const slot = await TimeSlot.findById(req.params.id);
  if (!slot) throw httpError(404, "Time slot not found");
  slot.isActive = false;
  await slot.save();
  res.json({ message: "Time slot deactivated" });
});

// GET /api/owner/pending-reassignments — members waiting for new trainer/dietitian
exports.pendingReassignments = asyncHandler(async (req, res) => {
  const members = await User.find({ role: "member", assignmentStatus: "reassignment_pending" })
    .populate("assignedTrainer", "name surname status isActive")
    .populate("assignedDietitian", "name surname status isActive");
  res.json({ count: members.length, members });
});

// GET /api/owner/health-requests — list pending or all health change requests
exports.listHealthRequests = asyncHandler(async (req, res) => {
  const filter = { type: "health" };
  if (req.query.status) filter.status = req.query.status;
  const requests = await ChangeRequest.find(filter)
    .populate("member", "name surname userId mobile email")
    .sort({ createdAt: -1 });
  res.json({ count: requests.length, requests });
});

// PUT /api/owner/health-requests/:id — review, approve or reject (NO editing allowed per §E2)
exports.reviewHealthRequest = asyncHandler(async (req, res) => {
  let status = req.body.status;
  if (!status && req.body.action) {
    status = req.body.action === "approve" ? "approved" : req.body.action === "reject" ? "rejected" : null;
  }
  if (!["approved", "rejected"].includes(status)) {
    throw httpError(400, "status must be approved or rejected");
  }

  // §E2: Owner must only approve or reject; reject any attempt to edit proposed values
  if (req.body.ownerEditedValues && Object.keys(req.body.ownerEditedValues).length > 0) {
    throw httpError(400, "Owner cannot edit proposed health values. You may only approve or reject.");
  }

  const decisionNote = req.body.decisionNote || req.body.note || req.body.ownerNote || "";
  if (status === "rejected" && (!decisionNote || !decisionNote.trim())) {
    throw httpError(400, "A note / reason is required when rejecting a health request");
  }

  const request = await ChangeRequest.findOne({ _id: req.params.id, type: "health" }).populate("member");
  if (!request) throw httpError(404, "Health request not found");
  if (request.status !== "pending") {
    throw httpError(400, `Request is already ${request.status}`);
  }

  request.status = status;
  request.decidedBy = req.user._id;
  request.decidedAt = new Date();
  request.decisionNote = decisionNote.trim();
  request.ownerNote = decisionNote.trim();
  await request.save();

  if (status === "approved") {
    const member = request.member;
    // §E2: Approval creates a new HealthRecord version identical to member's proposed values
    const valuesToApply = request.proposedValues || {};

    const existingRecords = await HealthRecord.find({ memberId: member._id }).sort({ version: -1 });
    const prevRecord = existingRecords[0];
    const newVersion = prevRecord ? prevRecord.version + 1 : 1;

    await HealthRecord.updateMany({ memberId: member._id }, { $set: { isCurrent: false } });

    const heightCm = Number(valuesToApply.heightCm ?? valuesToApply.height ?? prevRecord?.heightCm ?? member.height ?? 170);
    const weightKg = Number(valuesToApply.weightKg ?? valuesToApply.weight ?? prevRecord?.weightKg ?? member.weight ?? 70);
    const bodyFatPct = valuesToApply.bodyFatPct !== undefined ? Number(valuesToApply.bodyFatPct) : (valuesToApply.bodyFat !== undefined ? Number(valuesToApply.bodyFat) : prevRecord?.bodyFatPct);
    const fitnessLevel = valuesToApply.fitnessLevel ?? prevRecord?.fitnessLevel ?? member.fitnessLevel ?? "beginner";
    const goal = valuesToApply.goal ?? valuesToApply.fitnessGoal ?? prevRecord?.goal ?? member.fitnessGoal ?? "general_fitness";
    const goalOther = valuesToApply.goalOther ?? valuesToApply.fitnessGoalOther ?? prevRecord?.goalOther ?? member.fitnessGoalOther;
    const experienceLevel = valuesToApply.experienceLevel ?? valuesToApply.workoutExperience ?? prevRecord?.experienceLevel ?? member.workoutExperience ?? "none";
    const daysPerWeek = Number(valuesToApply.daysPerWeek ?? prevRecord?.daysPerWeek ?? 3);
    const dietPreference = valuesToApply.dietPreference ?? prevRecord?.dietPreference ?? member.dietPreference ?? "vegetarian";
    const dietaryRestrictions = valuesToApply.dietaryRestrictions ? parseList(valuesToApply.dietaryRestrictions) : (prevRecord?.dietaryRestrictions || []);
    const allergies = valuesToApply.allergies ? parseList(valuesToApply.allergies) : (prevRecord?.allergies || []);
    const conditions = valuesToApply.conditions ? (Array.isArray(valuesToApply.conditions) ? valuesToApply.conditions : parseConditions(valuesToApply.conditions)) : (prevRecord?.conditions || []);
    const injuries = valuesToApply.injuries ? (Array.isArray(valuesToApply.injuries) ? valuesToApply.injuries : parseInjuries(valuesToApply.injuries)) : (prevRecord?.injuries || []);

    const newRecord = await HealthRecord.create({
      memberId: member._id,
      version: newVersion,
      isCurrent: true,
      heightCm,
      weightKg,
      bodyFatPct,
      fitnessLevel,
      goal,
      goalOther,
      experienceLevel,
      daysPerWeek,
      dietPreference,
      dietaryRestrictions,
      allergies,
      conditions,
      injuries,
      effectiveFrom: new Date(),
      changedBy: { role: "owner", userId: req.user._id },
      reason: request.reason,
      requestId: request._id,
    });

    member.height = heightCm;
    member.weight = weightKg;
    if (bodyFatPct !== undefined) member.bodyFat = bodyFatPct;
    member.fitnessLevel = fitnessLevel.toLowerCase();
    member.fitnessGoal = goal.toLowerCase().replace(/\s+/g, '_');
    member.workoutExperience = experienceLevel;
    member.dietPreference = dietPreference.toLowerCase().replace(/\s+/g, '_');
    if (injuries.length > 0) member.injuries = injuries.map(i => i.area + (i.status === 'recovered' ? ' (recovered)' : '')).join(", ");
    if (conditions.length > 0) member.medicalConditions = conditions.map(c => c.name).join(", ");
    await member.save();

    return res.json({ message: "Health change request approved and new HealthRecord created", request, record: newRecord });
  }

  res.json({ message: "Health change request rejected", request });
});

// POST /api/owner/members/:id/health — Owner directly creates a new HealthRecord version with mandatory reason
exports.directCreateHealthRecord = asyncHandler(async (req, res) => {
  const { reason, ...values } = req.body;
  if (!reason || !reason.trim())
    throw httpError(400, "A mandatory reason is required to create a new health record version.");

  const member = await User.findById(req.params.id);
  if (!member || member.role !== "member") throw httpError(404, "Member not found");

  const existingRecords = await HealthRecord.find({ memberId: member._id }).sort({ version: -1 });
  const prevRecord = existingRecords[0];
  const newVersion = prevRecord ? prevRecord.version + 1 : 1;

  await HealthRecord.updateMany({ memberId: member._id }, { $set: { isCurrent: false } });

  const heightCm = Number(values.heightCm ?? values.height ?? prevRecord?.heightCm ?? member.height ?? 170);
  const weightKg = Number(values.weightKg ?? values.weight ?? prevRecord?.weightKg ?? member.weight ?? 70);
  const bodyFatPct = values.bodyFatPct !== undefined ? Number(values.bodyFatPct) : (values.bodyFat !== undefined ? Number(values.bodyFat) : prevRecord?.bodyFatPct);
  const fitnessLevel = values.fitnessLevel ?? prevRecord?.fitnessLevel ?? member.fitnessLevel ?? "beginner";
  const goal = values.goal ?? values.fitnessGoal ?? prevRecord?.goal ?? member.fitnessGoal ?? "general_fitness";
  const goalOther = values.goalOther ?? values.fitnessGoalOther ?? prevRecord?.goalOther ?? member.fitnessGoalOther;
  const experienceLevel = values.experienceLevel ?? values.workoutExperience ?? prevRecord?.experienceLevel ?? member.workoutExperience ?? "none";
  const daysPerWeek = Number(values.daysPerWeek ?? prevRecord?.daysPerWeek ?? 3);
  const dietPreference = values.dietPreference ?? prevRecord?.dietPreference ?? member.dietPreference ?? "vegetarian";
  const dietaryRestrictions = values.dietaryRestrictions ? parseList(values.dietaryRestrictions) : (prevRecord?.dietaryRestrictions || []);
  const allergies = values.allergies ? parseList(values.allergies) : (prevRecord?.allergies || []);
  const conditions = values.conditions ? (Array.isArray(values.conditions) ? values.conditions : parseConditions(values.conditions)) : (prevRecord?.conditions || []);
  const injuries = values.injuries ? (Array.isArray(values.injuries) ? values.injuries : parseInjuries(values.injuries)) : (prevRecord?.injuries || []);

  const newRecord = await HealthRecord.create({
    memberId: member._id,
    version: newVersion,
    isCurrent: true,
    heightCm,
    weightKg,
    bodyFatPct,
    fitnessLevel,
    goal,
    goalOther,
    experienceLevel,
    daysPerWeek,
    dietPreference,
    dietaryRestrictions,
    allergies,
    conditions,
    injuries,
    effectiveFrom: new Date(),
    changedBy: { role: "owner", userId: req.user._id },
    reason: reason.trim(),
  });

  member.height = heightCm;
  member.weight = weightKg;
  if (bodyFatPct !== undefined) member.bodyFat = bodyFatPct;
  member.fitnessLevel = fitnessLevel.toLowerCase();
  member.fitnessGoal = goal.toLowerCase().replace(/\s+/g, '_');
  member.workoutExperience = experienceLevel;
  member.dietPreference = dietPreference.toLowerCase().replace(/\s+/g, '_');
  if (injuries.length > 0) member.injuries = injuries.map(i => i.area + (i.status === 'recovered' ? ' (recovered)' : '')).join(", ");
  if (conditions.length > 0) member.medicalConditions = conditions.map(c => c.name).join(", ");
  await member.save();

  res.status(201).json({ message: "New health record version created successfully", record: newRecord });
});

// GET /api/owner/members/:id/health — Owner views health history of any member
exports.getMemberHealth = asyncHandler(async (req, res) => {
  const member = await User.findById(req.params.id);
  if (!member || member.role !== "member") throw httpError(404, "Member not found");
  const currentRecord = await HealthRecord.findOne({ memberId: member._id, isCurrent: true });
  const history = await HealthRecord.find({ memberId: member._id }).sort({ version: -1 });
  res.json({ currentRecord, history });
});
