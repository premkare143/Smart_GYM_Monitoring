const router = require("express").Router();
const c = require("../controllers/adherenceController");
const { protect, authorize } = require("../helper/auth");

// Member endpoints
router.post("/members/me/workout-logs/today", protect, authorize("member"), c.logTodayWorkout);
router.get("/members/me/streak", protect, authorize("member"), c.getMyStreak);
router.get("/members/me/workout-logs", protect, authorize("member"), c.getMyWorkoutLogs);
router.post("/members/me/diet-logs/today", protect, authorize("member"), c.logTodayDiet);
router.post("/members/me/supplement-logs/today", protect, authorize("member"), c.logTodaySupplements);
router.post("/members/me/weight-logs", protect, authorize("member"), c.logWeight);
router.get("/members/me/progress", protect, authorize("member"), c.getMyProgress);

// Staff / Owner endpoints
router.use(protect, authorize("owner", "trainer", "dietitian"));
router.get("/overview", c.getOverview);
router.get("/export.csv", c.exportReportsCsv);
router.post("/run-weekly-job", authorize("owner"), c.runWeeklyAdherenceJob);
router.get("/trainer/members/attendance-summary", authorize("trainer", "owner"), c.getTrainerAttendanceSummary);
router.get("/trainer/members/:id/attendance", authorize("trainer", "owner"), c.getTrainerMemberAttendance);
router.get("/owner/attendance/summary", authorize("owner"), c.getOwnerAttendanceSummary);
router.get("/owner/members/:id/attendance", authorize("owner"), c.getTrainerMemberAttendance);

module.exports = router;
