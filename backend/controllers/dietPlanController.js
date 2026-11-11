const DietPlan = require("../models/DietPlan");
const { asyncHandler, httpError } = require("../helper/utils");

// ── Dietitian: manage plans ───────────────────────────────────────────────────

// GET /api/diet-plans/member/:memberId — dietitian views plans for a member
exports.getPlansForMember = asyncHandler(async (req, res) => {
  const plans = await DietPlan.find({ member: req.params.memberId })
    .populate("dietitian", "name surname")
    .sort({ createdAt: -1 });
  res.json({ count: plans.length, plans });
});

// POST /api/diet-plans — dietitian creates a new plan
exports.createPlan = asyncHandler(async (req, res) => {
  const { memberId, meals, notes } = req.body;
  if (!memberId) throw httpError(400, "memberId is required");

  const plan = await DietPlan.create({
    member: memberId,
    dietitian: req.user._id,
    meals: meals || [],
    notes,
    status: "pending",
    source: "manual",
    isActive: true,
  });
  res.status(201).json({ plan });
});

// GET /api/diet-plans — owner views all plans
exports.getAllPlans = asyncHandler(async (req, res) => {
  const plans = await DietPlan.find({ isActive: true })
    .populate("member", "name surname userId")
    .populate("dietitian", "name surname userId")
    .sort({ createdAt: -1 });
  res.json({ count: plans.length, plans });
});

// PUT /api/diet-plans/:id — dietitian edits a plan (or owner approves/reviews)
exports.updatePlan = asyncHandler(async (req, res) => {
  const filter =
    req.user.role === "owner"
      ? { _id: req.params.id, isActive: true }
      : { _id: req.params.id, dietitian: req.user._id, isActive: true };
  const plan = await DietPlan.findOne(filter);
  if (!plan) throw httpError(404, "Plan not found");
  if (plan.status === "approved" && req.user.role !== "owner")
    throw httpError(400, "An approved plan cannot be edited. Create a new one.");

  const { meals, notes, status } = req.body;
  if (meals !== undefined) plan.meals = meals;
  if (notes !== undefined) plan.notes = notes;
  if (status) plan.status = status;
  if (status === "approved") plan.finalizedAt = new Date();
  await plan.save();
  res.json({ plan });
});

// PUT /api/diet-plans/:id/finalize — dietitian or owner finalizes (sets approved)
exports.finalizePlan = asyncHandler(async (req, res) => {
  const filter =
    req.user.role === "owner"
      ? { _id: req.params.id, isActive: true }
      : { _id: req.params.id, dietitian: req.user._id, isActive: true };
  const plan = await DietPlan.findOne(filter);
  if (!plan) throw httpError(404, "Plan not found");
  plan.status = "approved";
  plan.finalizedAt = new Date();
  await plan.save();
  res.json({ plan });
});

// ── Member: view own active plan ──────────────────────────────────────────────

// GET /api/diet-plans/my — member sees their active plan (all statuses)
exports.getMyPlan = asyncHandler(async (req, res) => {
  const plan = await DietPlan.findOne({
    member: req.user._id,
    isActive: true,
  }).populate("dietitian", "name surname");
  res.json({ plan });
});

// GET /api/diet-plans/my/approved — member sees only the approved plan
exports.getMyApprovedPlan = asyncHandler(async (req, res) => {
  const plan = await DietPlan.findOne({
    member: req.user._id,
    isActive: true,
    status: "approved",
  }).populate("dietitian", "name surname");
  res.json({ plan });
});
