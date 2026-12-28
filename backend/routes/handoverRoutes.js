const router = require("express").Router();
const c = require("../controllers/handoverController");
const { protect, authorize } = require("../helper/auth");

router.use(protect, authorize("owner", "trainer", "dietitian"));
router.get("/", c.listHandovers);
router.get("/former-members", c.listFormerMembers);
router.get("/:id", c.getHandoverDetail);
router.put("/:id", c.rejectMutation);
router.delete("/:id", c.rejectMutation);

module.exports = router;
