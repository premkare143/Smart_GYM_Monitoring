const router = require("express").Router();
const c = require("../controllers/workoutPlanController");
const { protect, authorize } = require("../helper/auth");

// ── Member Routes ────────────────────────────────────────────────────────────
router.post("/requests", protect, authorize("member"), c.createPlanRequest);
router.get("/requests/my", protect, authorize("member"), c.getMyPlanRequests);
router.get("/my", protect, authorize("member"), c.getMyPlan);
router.get("/my/approved", protect, authorize("member"), c.getMyApprovedPlan);
router.get("/my/active", protect, authorize("member"), c.getMyApprovedPlan);
router.get("/my/history", protect, authorize("member"), c.getMyPlanHistory);
router.get("/my/today", protect, authorize("member"), c.getTodayWorkout);
router.post("/my/progress", protect, authorize("member"), c.markProgress);

// ── Trainer / Owner Routes ───────────────────────────────────────────────────
router.use(protect, authorize("trainer", "owner"));

router.get("/requests/member/:memberId", c.getMemberPlanRequests);
router.get("/", c.getAllPlans);
router.get("/member/:memberId", c.getPlansForMember);
router.post("/generate/:memberId", c.generatePlan);
router.post("/", c.createPlan);
router.put("/:id", c.updatePlan);
router.post("/:id/approve", c.approvePlan);
router.put("/:id/finalize", c.approvePlan); // backward compatibility

module.exports = router;
