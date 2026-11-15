const router = require("express").Router();
const c = require("../controllers/memberController");
const plans = require("../controllers/workoutPlanController");
const { protect, authorize } = require("../helper/auth");

router.use(protect, authorize("member"));

router.get("/me", c.getProfile);
router.put("/me", c.updateProfile);
router.post("/me/submit", c.submitProfile);
router.get("/dashboard", c.getDashboard);
router.get("/trainers", c.listTrainers);
router.get("/trainers/:trainerId", c.getTrainerProfile);
router.get("/trainers/:trainerId/slots", c.listSlots);
router.post("/select-trainer", c.selectTrainer);
router.get("/change-requests", c.listChangeRequests);
router.post("/change-requests", c.createChangeRequest);
router.put("/change-password", c.changePassword);
router.get("/health", c.getHealthRecord);
router.put("/health", c.updateHealthRecord);
router.post("/health-requests", c.createHealthRequest);
router.get("/health-requests", c.listHealthRequests);

// Plan & Progress routes per §B2, §B5, §7, §F2
router.post("/plan-requests", plans.createPlanRequest);
router.get("/plan-requests", plans.getMyPlanRequests);
router.get("/plans/active", plans.getMyApprovedPlan);
router.get("/plans/history", plans.getMyPlanHistory);
router.get("/today", plans.getTodayWorkout);
router.post("/progress", plans.markProgress);

module.exports = router;
