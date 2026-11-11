const router = require("express").Router();
const c = require("../controllers/assignmentController");
const { protect, authorize } = require("../helper/auth");

router.use(protect, authorize("owner"));

router.get("/change-requests", c.listChangeRequests);
router.put("/change-requests/:id/approve", c.approveChangeRequest);
router.put("/change-requests/:id/reject", c.rejectChangeRequest);
router.get("/suggest-reassignment/:userId", c.suggestReassignment);
router.post("/confirm-reassignment", c.confirmReassignment);
router.get("/history/:memberId", c.getMemberHistory);

module.exports = router;
