const router = require("express").Router();
const c = require("../controllers/adherenceController");
const { protect, authorize } = require("../helper/auth");

// Member endpoints
router.post("/members/me/workout-logs/today", protect, authorize("member"), c.logTodayWorkout);
router.get("/members/me/streak", protect, authorize("member"), c.getMyStreak);
router.post("/members/me/diet-logs/today", protect, authorize("member"), c.logTodayDiet);
router.post("/members/me/supplement-logs/today", protect, authorize("member"), c.logTodaySupplements);
router.post("/members/me/weight-logs", protect, authorize("member"), c.logWeight);
router.get("/members/me/progress", protect, authorize("member"), c.getMyProgress);

// Staff / Owner endpoints
router.use(protect, authorize("owner", "trainer", "dietitian"));
router.get("/overview", c.getOverview);
router.get("/export.csv", c.exportReportsCsv);
router.post("/run-weekly-job", authorize("owner"), c.runWeeklyAdherenceJob);

module.exports = router;
