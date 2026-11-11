const router = require("express").Router();
const c = require("../controllers/dietPlanController");
const { protect, authorize } = require("../helper/auth");

// Member: view own plan
router.get("/my", protect, authorize("member"), c.getMyPlan);
router.get("/my/approved", protect, authorize("member"), c.getMyApprovedPlan);

// Dietitian / Owner: manage plans for members
router.use(protect, authorize("dietitian", "owner"));
router.get("/", c.getAllPlans);
router.get("/member/:memberId", c.getPlansForMember);
router.post("/", c.createPlan);
router.put("/:id", c.updatePlan);
router.put("/:id/finalize", c.finalizePlan);

module.exports = router;
