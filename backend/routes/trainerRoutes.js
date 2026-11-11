const router = require("express").Router();
const staff = require("../controllers/staffController");
const plans = require("../controllers/workoutPlanController");
const { protect, authorize } = require("../helper/auth");
const User = require("../models/User");
const { asyncHandler, httpError } = require("../helper/utils");

router.use(protect, authorize("trainer", "owner"));

// GET /api/trainer/members — list own members
router.get("/members", staff.assignedMembers);

// GET /api/trainer/members/:id — view single member details (own member only)
router.get("/members/:id", asyncHandler(async (req, res) => {
  const member = await User.findById(req.params.id)
    .populate("assignedTimeSlot")
    .populate("assignedTrainer", "name surname specialization")
    .populate("assignedDietitian", "name surname specialization");
  if (!member || member.role !== "member") throw httpError(404, "Member not found");

  if (req.user.role === "trainer" && (!member.assignedTrainer || !member.assignedTrainer.equals(req.user._id))) {
    throw httpError(403, "Access denied. You can only view details for your assigned members.");
  }

  res.json({ member });
}));

// GET /api/trainer/members/:id/health — view member health current & history (own member only)
router.get("/members/:id/health", staff.getMemberHealth);

// POST /api/trainer/members/:id/plans/generate — generate new ML workout plan draft
router.post("/members/:id/plans/generate", plans.generatePlan);

// GET /api/trainer/members/:id/plans — list all drafts and approved plans for member
router.get("/members/:id/plans", plans.getPlansForMember);

// PUT /api/trainer/plans/:id — edit draft plan
router.put("/plans/:id", plans.updatePlan);

// POST /api/trainer/plans/:id/approve — approve single plan and archive previous active
router.post("/plans/:id/approve", plans.approvePlan);

module.exports = router;

