const router = require("express").Router();
const c = require("../controllers/ownerController");
const { protect, authorize } = require("../helper/auth");

router.use(protect, authorize("owner"));

router.get("/dashboard", c.dashboard);
router.route("/users").get(c.listUsers).post(c.createUser);
router
  .route("/users/:id")
  .get(c.getUser)
  .put(c.updateUser)
  .delete(c.deleteUser);
router.put("/users/:id/password", c.resetPassword);
router.get("/password-requests", c.listPasswordRequests);
router.put("/members/:id/assign", c.assignMember);
router.get("/members/:id/detail", c.getMemberDetail);
router.get("/pending-reassignments", c.pendingReassignments);

// Health requests & Health record management
router.get("/health-requests", c.listHealthRequests);
router.put("/health-requests/:id", c.reviewHealthRequest);
router.post("/members/:id/health", c.directCreateHealthRecord);
router.get("/members/:id/health", c.getMemberHealth);

// TimeSlot management
router.route("/time-slots").get(c.listTimeSlots).post(c.createTimeSlot);
router.delete("/time-slots/:id", c.deleteTimeSlot);

module.exports = router;
