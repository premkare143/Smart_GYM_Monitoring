const router = require("express").Router();
const c = require("../controllers/recommendationController");
const { protect, authorize } = require("../helper/auth");

router.get("/", protect, (_req, res) => {
  res.json({
    status: "active",
    available: true,
    message: "SGMS Recommendation Engine online.",
  });
});

// Member: get approved suggestion
router.get(
  "/member/my-suggestions",
  protect,
  authorize("member"),
  c.getMemberApprovedSuggestion
);

// Member: workout plan change requests
router.post(
  "/workout-change-requests",
  protect,
  authorize("member"),
  c.createWorkoutPlanChangeRequest
);
router.get(
  "/workout-change-requests/member",
  protect,
  authorize("member"),
  c.getMemberWorkoutChangeRequests
);

// Trainer: view + dismiss workout plan change requests
router.get(
  "/workout-change-requests/trainer",
  protect,
  authorize("trainer", "owner"),
  c.getTrainerWorkoutChangeRequests
);
router.put(
  "/workout-change-requests/:id/dismiss",
  protect,
  authorize("trainer", "owner"),
  c.dismissWorkoutChangeRequest
);

// Trainer or Owner triggers/fetches AI suggestion for a specific member (?force=true to regenerate)
router.get(
  "/workout/:memberId",
  protect,
  authorize("trainer", "owner"),
  c.getWorkoutSuggestion
);

router.post(
  "/workout/:memberId",
  protect,
  authorize("trainer", "owner"),
  require("../controllers/workoutPlanController").generatePlan
);

// Trainer reviews, edits, and approves AI suggestion
router.put(
  "/workout/:id/review",
  protect,
  authorize("trainer", "owner"),
  c.reviewWorkoutSuggestion
);

// Deferred diet recommendation route
router.get(
  "/diet/:memberId",
  protect,
  authorize("member", "owner", "dietitian"),
  c.dietRecommendation
);

module.exports = router;
