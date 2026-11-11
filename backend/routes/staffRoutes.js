const router = require("express").Router();
const c = require("../controllers/staffController");
const { protect, authorize } = require("../helper/auth");

router.use(protect, authorize("trainer", "dietitian"));

router.route("/me").get(c.getProfile).put(c.updateProfile);
router.put("/me/password", c.changePassword);
router.get("/members", c.assignedMembers);
router.get("/members/:id/health", c.getMemberHealth);

module.exports = router;
