const User = require("../models/User");
const TimeSlot = require("../models/TimeSlot");
const WorkoutPlan = require("../models/WorkoutPlan");
const DietPlan = require("../models/DietPlan");
const ChangeRequest = require("../models/ChangeRequest");
const AssignmentHistory = require("../models/AssignmentHistory");
const HealthRecord = require("../models/HealthRecord");
const PlanRequest = require("../models/PlanRequest");
const { asyncHandler, httpError, pick } = require("../helper/utils");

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

const HEALTH_FIELDS = [
  "height", "weight", "bodyFat",
  "fitnessLevel", "fitnessGoal", "fitnessGoalOther",
  "workoutExperience",
  "dietPreference", "dietPreferenceOther",
  "medicalConditions", "allergies", "injuries", "dietaryRestrictions",
];

const PERSONAL_FIELDS = [
  "name", "surname", "email", "gender", "dob", "address", "mobile",
];

// Fields a member may set on initial profile setup
const MEMBER_PROFILE_FIELDS = [...PERSONAL_FIELDS, ...HEALTH_FIELDS];

// GET /api/member/me — get own profile
exports.getProfile = asyncHandler(async (req, res) => {
  const member = await User.findById(req.user._id)
    .populate("assignedTrainer", "name surname specialization availability experience qualification experienceDetails shift")
    .populate("assignedDietitian", "name surname specialization shift availability experience qualification")
    .populate("assignedTimeSlot");
  res.json({ member });
});

// PUT /api/member/me — update own profile (any time)
exports.updateProfile = asyncHandler(async (req, res) => {
  const member = await User.findById(req.user._id);

  if (member.profileSubmitted) {
    const attemptedHealthUpdates = HEALTH_FIELDS.filter(k => req.body[k] !== undefined && String(req.body[k] ?? "") !== String(member[k] ?? ""));
    if (attemptedHealthUpdates.length > 0) {
      throw httpError(403, "Health information is locked after profile submission. To change your health information, send a request to the Owner.");
    }

    // P2: Lock personal information unless member has an Owner-approved, unconsumed, unexpired 'personal' ChangeRequest
    const attemptedPersonalUpdates = PERSONAL_FIELDS.filter((k) => {
      if (req.body[k] === undefined) return false;
      const incoming = k === "dob" && req.body[k] ? new Date(req.body[k]).toISOString().slice(0, 10) : String(req.body[k] ?? "");
      const current = k === "dob" && member[k] ? new Date(member[k]).toISOString().slice(0, 10) : String(member[k] ?? "");
      return incoming !== current;
    });
    if (attemptedPersonalUpdates.length > 0) {
      const unlockReq = await ChangeRequest.findOne({
        member: member._id,
        type: "personal",
        status: { $in: ["Approved", "approved"] },
        editUnlocked: true,
        consumedAt: null,
        unlockExpiresAt: { $gt: new Date() },
      });
      if (!unlockReq) {
        const err = httpError(403, "Personal information is locked. Ask the Owner for permission.");
        err.code = "PERSONAL_INFO_LOCKED";
        throw err;
      }

      const PersonalInfoVersion = require("../models/PersonalInfoVersion");
      const lastVer = await PersonalInfoVersion.findOne({ member: member._id }).sort({ version: -1 });
      const prevData = pick(member.toObject(), PERSONAL_FIELDS);
      member.set(pick(req.body, PERSONAL_FIELDS));
      await PersonalInfoVersion.create({
        member: member._id,
        version: (lastVer?.version || 0) + 1,
        data: { previous: prevData, updated: pick(member.toObject(), PERSONAL_FIELDS) },
        changedBy: member._id,
        requestId: unlockReq._id,
        effectiveFrom: new Date(),
      });
      unlockReq.status = "Completed";
      unlockReq.editUnlocked = false;
      unlockReq.consumedAt = new Date();
      await unlockReq.save();
    } else if (req.body.consumePersonalUnlock === true) {
      const unlockReq = await ChangeRequest.findOne({
        member: member._id,
        type: "personal",
        status: { $in: ["Approved", "approved"] },
        editUnlocked: true,
        consumedAt: null,
        unlockExpiresAt: { $gt: new Date() },
      });
      if (unlockReq) {
        unlockReq.status = "Completed";
        unlockReq.editUnlocked = false;
        unlockReq.consumedAt = new Date();
        await unlockReq.save();
      }
    }
  } else {
    member.set(pick(req.body, MEMBER_PROFILE_FIELDS));
  }

  const trainerId = req.body.trainerId || req.body.assignedTrainer;
  if (trainerId) {
    const trainer = await User.findOne({
      _id: trainerId,
      role: "trainer",
      status: "active",
      isActive: true,
    });
    if (trainer) {
      member.assignedTrainer = trainer._id;
      member.assignmentStatus = "active";
      const shift = trainer.shift || "morning";
      const dietitian = await autoAssignDietitian(member._id, shift);
      if (dietitian) member.assignedDietitian = dietitian._id;
    }
  }

  if (req.body.timeSlotId) {
    const targetSlotId = req.body.timeSlotId.toString();
    const currentSlotId = member.assignedTimeSlot ? member.assignedTimeSlot.toString() : null;

    if (currentSlotId !== targetSlotId) {
      const slot = await TimeSlot.findOneAndUpdate(
        { _id: targetSlotId, isBooked: false, isActive: true },
        { isBooked: true, bookedBy: member._id },
        { new: true }
      );
      if (slot) {
        if (member.assignedTimeSlot) {
          await TimeSlot.findByIdAndUpdate(member.assignedTimeSlot, {
            isBooked: false,
            bookedBy: null,
          });
        }
        member.assignedTimeSlot = slot._id;
      }
    }
  }

  await member.save();
  const updated = await User.findById(member._id)
    .populate("assignedTrainer", "name surname specialization availability experience qualification experienceDetails shift")
    .populate("assignedDietitian", "name surname specialization shift availability experience qualification")
    .populate("assignedTimeSlot");
  res.json({ member: updated });
});

// POST /api/member/me/submit — first-time profile submission
// Sets profileSubmitted = true. Cannot be called again to "re-submit".
exports.submitProfile = asyncHandler(async (req, res) => {
  const member = await User.findById(req.user._id);
  if (member.profileSubmitted)
    throw httpError(400, "Profile already submitted. Use update instead.");

  member.set(pick(req.body, MEMBER_PROFILE_FIELDS));
  member.profileSubmitted = true;

  const trainerId = req.body.trainerId || req.body.assignedTrainer;
  if (trainerId) {
    const trainer = await User.findOne({
      _id: trainerId,
      role: "trainer",
      status: "active",
      isActive: true,
    });
    if (trainer) {
      member.assignedTrainer = trainer._id;
      member.assignmentStatus = "active";
      const shift = trainer.shift || "morning";
      const dietitian = await autoAssignDietitian(member._id, shift);
      if (dietitian) member.assignedDietitian = dietitian._id;
    }
  }

  if (req.body.timeSlotId) {
    const slot = await TimeSlot.findOneAndUpdate(
      { _id: req.body.timeSlotId, isBooked: false, isActive: true },
      { isBooked: true, bookedBy: member._id },
      { new: true }
    );
    if (slot) member.assignedTimeSlot = slot._id;
  }

  await member.save();

  // Create HealthRecord v1 (or next version)
  const existingRecords = await HealthRecord.find({ memberId: member._id }).sort({ version: -1 });
  const nextVersion = existingRecords.length > 0 ? existingRecords[0].version + 1 : 1;
  await HealthRecord.updateMany({ memberId: member._id }, { $set: { isCurrent: false } });

  await HealthRecord.create({
    memberId: member._id,
    version: nextVersion,
    isCurrent: true,
    heightCm: member.height || 170,
    weightKg: member.weight || 70,
    bodyFatPct: member.bodyFat,
    fitnessLevel: member.fitnessLevel || "beginner",
    goal: member.fitnessGoal || "general_fitness",
    goalOther: member.fitnessGoalOther,
    experienceLevel: member.workoutExperience || "none",
    dietPreference: member.dietPreference || "vegetarian",
    dietaryRestrictions: parseList(member.dietaryRestrictions),
    allergies: parseList(member.allergies),
    conditions: parseConditions(member.medicalConditions),
    injuries: parseInjuries(member.injuries),
    effectiveFrom: new Date(),
    changedBy: { role: "member", userId: member._id },
    reason: "Initial profile submission",
  });

  // §F2: Create initial PlanRequest if trainer is assigned
  if (member.assignedTrainer) {
    const existingReq = await PlanRequest.findOne({
      member: member._id,
      status: { $in: ["Open", "open"] },
    });
    if (!existingReq) {
      await PlanRequest.create({
        member: member._id,
        trainer: member.assignedTrainer,
        kind: "initial",
        note: "Initial workout plan request on profile setup",
        status: "Open",
      });
    }
  }

  const updated = await User.findById(member._id)
    .populate("assignedTrainer", "name surname specialization availability experience qualification experienceDetails shift")
    .populate("assignedDietitian", "name surname specialization shift availability experience qualification")
    .populate("assignedTimeSlot");
  res.json({ member: updated });
});

// GET /api/member/trainers — list available trainers, optionally filtered by shift (morning vs evening)
// Excludes sensitive fields (mobile, email, password, documents, other members)
exports.listTrainers = asyncHandler(async (req, res) => {
  const filter = {
    role: "trainer",
    status: "active",
    isActive: true,
  };

  const { shift } = req.query;
  if (shift && ["morning", "evening"].includes(shift.toLowerCase())) {
    const s = shift.toLowerCase();
    const morningPattern = /06:|07:|08:|09:|10:|11:|12:|morning|am/i;
    const eveningPattern = /01:|02:|03:|04:|05:|06:|07:|08:|09:|10:|evening|pm/i;
    const pat = s === "morning" ? morningPattern : eveningPattern;

    filter.$or = [
      { shift: s },
      { shift: "both" },
      { shift: { $exists: false } },
      { availability: pat },
    ];
  }

  const trainers = await User.find(filter)
    .select("name surname specialization availability experience qualification experienceDetails shift");
  res.json({ count: trainers.length, trainers });
});

// GET /api/member/trainers/:trainerId — get safe public profile of a single trainer
exports.getTrainerProfile = asyncHandler(async (req, res) => {
  const trainer = await User.findOne({
    _id: req.params.trainerId,
    role: "trainer",
    status: "active",
    isActive: true,
  }).select("name surname specialization availability experience qualification experienceDetails shift");

  if (!trainer) throw httpError(404, "Trainer not found or unavailable");
  res.json({ trainer });
});

// GET /api/member/trainers/:trainerId/slots — available (unbooked) slots for a trainer
exports.listSlots = asyncHandler(async (req, res) => {
  const trainer = await User.findOne({
    _id: req.params.trainerId,
    role: "trainer",
    status: "active",
    isActive: true,
  });
  if (!trainer) throw httpError(404, "Trainer not found or unavailable");

  const slots = await TimeSlot.find({
    trainer: trainer._id,
    isBooked: false,
    isActive: true,
  }).sort({ day: 1, startTime: 1 });
  res.json({ count: slots.length, slots });
});

// POST /api/member/select-trainer — select trainer + optional slot; auto-assign dietitian
// Body: { trainerId, timeSlotId? }
exports.selectTrainer = asyncHandler(async (req, res) => {
  const member = await User.findById(req.user._id);
  const { trainerId, timeSlotId } = req.body;

  if (!trainerId)
    throw httpError(400, "trainerId is required");

  // Verify trainer
  const trainer = await User.findOne({
    _id: trainerId,
    role: "trainer",
    status: "active",
    isActive: true,
  });
  if (!trainer) throw httpError(404, "Trainer not found or unavailable");

  let slot = null;
  if (timeSlotId) {
    const targetSlotId = timeSlotId.toString();
    const currentSlotId = member.assignedTimeSlot ? member.assignedTimeSlot.toString() : null;

    if (currentSlotId === targetSlotId) {
      slot = await TimeSlot.findOne({
        _id: timeSlotId,
        trainer: trainerId,
        bookedBy: member._id,
        isBooked: true,
        isActive: true,
      });
    }

    if (!slot) {
      // Verify and lock the slot (conflict check)
      slot = await TimeSlot.findOneAndUpdate(
        {
          _id: timeSlotId,
          trainer: trainerId,
          isBooked: false,
          isActive: true,
        },
        { isBooked: true, bookedBy: member._id },
        { new: true },
      );
      if (!slot)
        throw httpError(409, "This time slot is no longer available. Please choose another.");

      // Free previous slot if any
      if (member.assignedTimeSlot && !member.assignedTimeSlot.equals(slot._id)) {
        await TimeSlot.findByIdAndUpdate(member.assignedTimeSlot, {
          isBooked: false,
          bookedBy: null,
        });
      }
    }
    member.assignedTimeSlot = slot._id;
  }

  const isTrainerChanged = member.assignedTrainer && !member.assignedTrainer.equals(trainer._id);
  const isNewAssignment = !member.assignedTrainer;

  // Record assignment history for trainer
  if (isTrainerChanged) {
    await AssignmentHistory.create({
      member: member._id,
      role: "trainer",
      person: member.assignedTrainer,
      timeSlot: member.assignedTimeSlot,
      fromDate: member.createdAt,
      toDate: new Date(),
      reason: "Trainer changed by member",
    });
  }

  member.assignedTrainer = trainer._id;

  // §F2: Manage PlanRequest lifecycle on trainer selection / transfer
  if (isTrainerChanged || isNewAssignment) {
    await PlanRequest.updateMany(
      { member: member._id, status: { $in: ["Open", "open"] } },
      { $set: { status: "Cancelled" } }
    );
    await PlanRequest.create({
      member: member._id,
      trainer: trainer._id,
      kind: isTrainerChanged ? "transfer" : "initial",
      note: isTrainerChanged
        ? "Transfer request following trainer reassignment"
        : "Initial workout plan request on trainer selection",
      status: "Open",
    });
  }

  // ── Auto-assign Dietitian ─────────────────────────────────────────────
  const targetShift = slot?.shift || trainer.shift || "morning";
  const dietitian = await autoAssignDietitian(member._id, targetShift);
  if (dietitian) {
    if (member.assignedDietitian && !member.assignedDietitian.equals(dietitian._id)) {
      await AssignmentHistory.create({
        member: member._id,
        role: "dietitian",
        person: member.assignedDietitian,
        shift: targetShift,
        fromDate: member.createdAt,
        toDate: new Date(),
        reason: "Dietitian changed due to trainer/slot change",
      });
    }
    member.assignedDietitian = dietitian._id;
    member.assignmentStatus = "active";
    try {
      const DietPlan = require("../models/DietPlan");
      const DietRequest = require("../models/DietRequest");
      const hasPlan = await DietPlan.exists({ member: member._id, status: { $in: ["approved", "archived"] } });
      const hasOpen = await DietRequest.exists({ member: member._id, status: "Open" });
      if (!hasPlan && !hasOpen) {
        await DietRequest.create({
          member: member._id,
          dietitian: dietitian._id,
          kind: "initial",
          note: "Initial diet plan request created on dietitian assignment",
          status: "Open",
        });
      }
    } catch (_e) {
      // Non-fatal
    }
  } else {
    member.assignmentStatus = "active";
  }

  await member.save();

  const updated = await User.findById(member._id)
    .populate("assignedTrainer", "name surname specialization availability experience qualification experienceDetails shift")
    .populate("assignedDietitian", "name surname specialization shift availability experience qualification")
    .populate("assignedTimeSlot");

  res.json({ member: updated });
});

// GET /api/member/dashboard — trainer, dietitian, approved plans
exports.getDashboard = asyncHandler(async (req, res) => {
  const member = await User.findById(req.user._id)
    .populate("assignedTrainer", "name surname specialization availability experience qualification experienceDetails shift")
    .populate("assignedDietitian", "name surname specialization shift availability experience qualification")
    .populate("assignedTimeSlot");

  const [workoutPlan, dietPlan] = await Promise.all([
    WorkoutPlan.findOne({
      member: req.user._id,
      isActive: true,
    }).populate("trainer", "name surname specialization"),
    DietPlan.findOne({
      member: req.user._id,
      isActive: true,
    }).populate("dietitian", "name surname specialization"),
  ]);

  res.json({ member, workoutPlan, dietPlan });
});

// GET /api/member/change-requests — member's own change requests
exports.listChangeRequests = asyncHandler(async (req, res) => {
  const requests = await ChangeRequest.find({ member: req.user._id })
    .populate("oldAssignee", "name surname")
    .populate("newAssignee", "name surname")
    .sort({ createdAt: -1 });
  res.json({ count: requests.length, requests });
});

// POST /api/member/change-requests — submit a change request (O1: validated & idempotent)
exports.createChangeRequest = asyncHandler(async (req, res) => {
  const { validateReason } = require("../helper/requestGuards");
  const { type, reason, clientRequestId } = req.body;
  if (!type) throw httpError(400, "type is required");
  if (!["trainer", "dietitian", "personal"].includes(type))
    throw httpError(400, "type must be trainer, dietitian, or personal");

  const cleanReason = validateReason(reason);
  const member = await User.findById(req.user._id);

  if (clientRequestId) {
    const byClient = await ChangeRequest.findOne({ member: member._id, type, clientRequestId });
    if (byClient) return res.status(200).json({ changeRequest: byClient, duplicate: true });
  }

  const existing = await ChangeRequest.findOne({
    member: member._id,
    type,
    $or: [
      { status: { $in: ["pending", "Pending"] } },
      { editUnlocked: true, consumedAt: null, unlockExpiresAt: { $gt: new Date() } },
    ],
  });
  if (existing) {
    return res.status(409).json({
      message: `You already have an open ${type} request.`,
      request: existing,
    });
  }

  const oldAssignee =
    type === "trainer" ? member.assignedTrainer : type === "dietitian" ? member.assignedDietitian : null;

  const cr = await ChangeRequest.create({
    member: member._id,
    type,
    reason: cleanReason,
    clientRequestId: clientRequestId || null,
    status: "Pending",
    oldAssignee: oldAssignee || null,
  });

  res.status(201).json({ changeRequest: cr });
});

// PUT /api/member/change-password
exports.changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword)
    throw httpError(400, "Current and new password are required");
  if (String(newPassword).length < 6)
    throw httpError(400, "New password must be at least 6 characters");

  const user = await User.findById(req.user._id).select("+password");
  if (!user || !(await user.matchPassword(currentPassword))) {
    throw httpError(401, "Current password is incorrect");
  }

  user.password = newPassword;
  user.isTemporaryPassword = false;
  await user.save();

  res.json({ message: "Password updated successfully", isTemporaryPassword: false });
});

// GET /api/member/health — member's own current health record, history, and edit unlock status
exports.getHealthRecord = asyncHandler(async (req, res) => {
  const currentRecord = await HealthRecord.findOne({ memberId: req.user._id, isCurrent: true });
  const history = await HealthRecord.find({ memberId: req.user._id }).sort({ version: -1 });

  const now = new Date();
  const activePermission = await ChangeRequest.findOne({
    member: req.user._id,
    type: "health",
    editUnlocked: true,
    consumedAt: null,
    unlockExpiresAt: { $gt: now },
  }).sort({ createdAt: -1 });

  const latestRequest = await ChangeRequest.findOne({
    member: req.user._id,
    type: "health",
  }).sort({ createdAt: -1 });

  const isExpired = Boolean(
    latestRequest &&
    latestRequest.editUnlocked &&
    !latestRequest.consumedAt &&
    latestRequest.unlockExpiresAt &&
    new Date(latestRequest.unlockExpiresAt) <= now
  );

  res.json({
    currentRecord,
    history,
    editUnlocked: Boolean(activePermission),
    activePermission,
    latestRequest,
    isExpired,
  });
});

// PUT /api/member/health — update health information when edit is unlocked (§F1)
exports.updateHealthRecord = asyncHandler(async (req, res) => {
  const now = new Date();
  const member = await User.findById(req.user._id);
  if (!member) throw httpError(404, "Member not found");

  // Check for active edit permission
  const activePermission = await ChangeRequest.findOne({
    member: req.user._id,
    type: "health",
    editUnlocked: true,
    consumedAt: null,
    unlockExpiresAt: { $gt: now },
  }).sort({ createdAt: -1 });

  if (!activePermission) {
    const expiredRequest = await ChangeRequest.findOne({
      member: req.user._id,
      type: "health",
      editUnlocked: true,
      consumedAt: null,
      unlockExpiresAt: { $lte: now },
    }).sort({ createdAt: -1 });

    if (expiredRequest) {
      throw httpError(403, "Request expired. Send a new request.");
    }
    throw httpError(403, "Health information is locked. Ask the Owner for permission.");
  }

  // Find previous records to determine next version
  const existingRecords = await HealthRecord.find({ memberId: member._id }).sort({ version: -1 });
  const prevRecord = existingRecords[0];
  const newVersion = prevRecord ? prevRecord.version + 1 : 1;

  // Extract and validate incoming values
  const heightCm = Number(req.body.heightCm ?? req.body.height ?? prevRecord?.heightCm ?? member.height ?? 170);
  const weightKg = Number(req.body.weightKg ?? req.body.weight ?? prevRecord?.weightKg ?? member.weight ?? 70);
  if (isNaN(heightCm) || heightCm <= 0) throw httpError(400, "Height must be a positive number");
  if (isNaN(weightKg) || weightKg <= 0) throw httpError(400, "Weight must be a positive number");

  const bodyFatPct = req.body.bodyFatPct !== undefined ? Number(req.body.bodyFatPct) : (req.body.bodyFat !== undefined ? Number(req.body.bodyFat) : prevRecord?.bodyFatPct);
  const fitnessLevel = req.body.fitnessLevel ?? prevRecord?.fitnessLevel ?? member.fitnessLevel ?? "beginner";
  const goal = req.body.goal ?? req.body.fitnessGoal ?? prevRecord?.goal ?? member.fitnessGoal ?? "general_fitness";
  const goalOther = req.body.goalOther ?? req.body.fitnessGoalOther ?? prevRecord?.goalOther ?? member.fitnessGoalOther;
  const experienceLevel = req.body.experienceLevel ?? req.body.workoutExperience ?? prevRecord?.experienceLevel ?? member.workoutExperience ?? "none";
  const daysPerWeek = Number(req.body.daysPerWeek ?? prevRecord?.daysPerWeek ?? 3);
  const dietPreference = req.body.dietPreference ?? prevRecord?.dietPreference ?? member.dietPreference ?? "vegetarian";
  const dietaryRestrictions = req.body.dietaryRestrictions ? parseList(req.body.dietaryRestrictions) : (prevRecord?.dietaryRestrictions || []);
  const allergies = req.body.allergies ? parseList(req.body.allergies) : (prevRecord?.allergies || []);
  const conditions = req.body.conditions ? (Array.isArray(req.body.conditions) ? req.body.conditions : parseConditions(req.body.conditions)) : (prevRecord?.conditions || []);
  const injuries = req.body.injuries ? (Array.isArray(req.body.injuries) ? req.body.injuries : parseInjuries(req.body.injuries)) : (prevRecord?.injuries || []);

  // Set previous records isCurrent = false
  await HealthRecord.updateMany({ memberId: member._id }, { $set: { isCurrent: false } });

  // Create NEW HealthRecord version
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
    changedBy: { role: "member", userId: member._id },
    reason: activePermission.reason || "Member health update",
    requestId: activePermission._id,
  });

  // Update member User fields
  member.height = heightCm;
  member.weight = weightKg;
  if (bodyFatPct !== undefined) member.bodyFat = bodyFatPct;
  member.fitnessLevel = fitnessLevel.toLowerCase();
  member.fitnessGoal = goal.toLowerCase().replace(/\s+/g, '_');
  if (goalOther) member.fitnessGoalOther = goalOther;
  member.workoutExperience = experienceLevel;
  member.dietPreference = dietPreference.toLowerCase().replace(/\s+/g, '_');
  if (injuries.length > 0) member.injuries = injuries.map(i => i.area + (i.status === 'recovered' ? ' (recovered)' : '')).join(", ");
  if (conditions.length > 0) member.medicalConditions = conditions.map(c => c.name).join(", ");
  await member.save();

  // Mark permission consumed
  activePermission.status = "Completed";
  activePermission.consumedAt = new Date();
  activePermission.resultingHealthVersion = newVersion;
  activePermission.editUnlocked = false;
  await activePermission.save();

  res.json({
    message: "Health information updated successfully",
    record: newRecord,
    version: newVersion,
  });
});

// POST /api/member/health-requests — submit a health update request to Owner (O1)
exports.createHealthRequest = asyncHandler(async (req, res) => {
  const { validateReason } = require("../helper/requestGuards");
  const { proposedValues, reason, areas, clientRequestId } = req.body;
  const cleanReason = validateReason(reason);

  if (clientRequestId) {
    const byClient = await ChangeRequest.findOne({ member: req.user._id, type: "health", clientRequestId });
    if (byClient) return res.status(200).json({ message: "Request already received", request: byClient, duplicate: true });
  }

  // Only ONE open request per member (§F1, O1)
  const openRequest = await ChangeRequest.findOne({
    member: req.user._id,
    type: "health",
    $or: [
      { status: { $in: ["pending", "Pending"] } },
      {
        editUnlocked: true,
        consumedAt: null,
        unlockExpiresAt: { $gt: new Date() },
      },
    ],
  });
  if (openRequest) {
    return res.status(409).json({
      message: "You already have an open health request.",
      request: openRequest,
    });
  }

  const cr = await ChangeRequest.create({
    member: req.user._id,
    type: "health",
    reason: cleanReason,
    areas: areas || null,
    clientRequestId: clientRequestId || null,
    proposedValues: proposedValues || null,
    status: "Pending",
    editUnlocked: false,
  });

  res.status(201).json({ message: "Health update request submitted successfully to Owner", request: cr });
});

// GET /api/member/health-requests — view own health requests
exports.listHealthRequests = asyncHandler(async (req, res) => {
  const requests = await ChangeRequest.find({ member: req.user._id, type: "health" }).sort({ createdAt: -1 });
  res.json({ requests });
});

// ── Internal helper ───────────────────────────────────────────────────────────
async function autoAssignDietitian(memberId, slotShift) {
  const shiftMatch = slotShift === "morning" ? ["morning", "both"] : ["evening", "both"];

  const candidates = await User.find({
    role: "dietitian",
    status: "active",
    isActive: true,
    shift: { $in: shiftMatch },
  }).select("_id");

  if (!candidates.length) return null;

  const counts = await Promise.all(
    candidates.map(async (d) => {
      const count = await User.countDocuments({
        role: "member",
        assignedDietitian: d._id,
        assignmentStatus: "active",
      });
      return { dietitian: d, count };
    }),
  );

  counts.sort((a, b) => a.count - b.count);
  return counts[0].dietitian;
}

module.exports.autoAssignDietitian = autoAssignDietitian;
