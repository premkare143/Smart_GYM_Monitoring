const router = require("express").Router();
const c = require("../controllers/progressionController");
const { protect, authorize } = require("../helper/auth");

// Member rating
router.post("/members/me/exercise-rating", protect, authorize("member"), c.rateExercise);

// Trainer & Owner
router.get("/trainer/members/:id/progression-settings", protect, authorize("trainer", "owner"), c.getProgressionSettings);
router.put("/trainer/members/:id/progression-settings", protect, authorize("trainer"), c.updateProgressionSettings);
router.post("/trainer/members/:id/progression/hold", protect, authorize("trainer"), c.toggleHoldExercise);
router.post("/trainer/members/:id/progression/revert", protect, authorize("trainer"), c.revertProgression);
router.get("/trainer/members/:id/progression-events", protect, authorize("trainer", "owner"), c.getMemberProgressionEvents);

// Owner read-only
router.get("/owner/members/:id/progression-events", protect, authorize("owner"), c.getMemberProgressionEvents);
router.get("/owner/progression/summary", protect, authorize("owner"), c.getOwnerProgressionSummary);

module.exports = router;
