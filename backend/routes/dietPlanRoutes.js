const router = require("express").Router();
const c = require("../controllers/dietPlanController");
const { protect, authorize } = require("../helper/auth");

// Member endpoints
router.get("/my", protect, authorize("member"), c.getMyPlan);
router.get("/my/approved", protect, authorize("member"), c.getMyApprovedPlan);
router.get("/my/history", protect, authorize("member"), c.getMyHistory);
router.get("/my/requests", protect, authorize("member"), c.getMyRequests);
router.post("/requests", protect, authorize("member"), c.createDietRequest);
router.post("/supplements/suggest", protect, authorize("member"), c.suggestSupplements); // disabled (403)
router.post("/supplement-requests", protect, authorize("member"), c.createSupplementRequest);
router.get("/my/supplement-requests", protect, authorize("member"), c.getMySupplementRequests);
router.get("/my/supplements", protect, authorize("member"), c.getMySupplements);

// Dietitian / Owner endpoints
router.use(protect, authorize("dietitian", "owner"));
router.get("/my-members", c.getDietitianMembers);
router.get("/supplements/all", c.getAllSupplements);
router.get("/member/:memberId/overview", c.getMemberOverview);
router.post("/member/:memberId/generate", c.generateDietDraft);
router.post("/member/:memberId/supplements/generate", c.generateSupplementDraft);
router.put("/supplements/:id", c.updateSupplementDraft);
router.put("/supplements/:id/approve", c.approveSupplementDraft);
router.get("/", c.getAllPlans);
router.get("/member/:memberId", c.getPlansForMember);
router.post("/", c.createPlan);
router.put("/:id", c.updatePlan);
router.put("/:id/approve", c.approvePlan);
router.put("/:id/finalize", c.approvePlan);

module.exports = router;
