const router = require("express").Router();
const c = require("../controllers/membershipController");
const { protect, authorize } = require("../helper/auth");

// Member endpoints
router.get("/my", protect, authorize("member"), c.getMyMembership);
router.get("/payment-methods", protect, authorize("member"), c.getPublicPaymentSettings);
router.post("/claims", protect, authorize("member"), c.createPaymentClaim);

// Owner endpoints
router.use(protect, authorize("owner"));
router.get("/settings", c.getPaymentSettings);
router.put("/settings", c.updatePaymentSettings);
router.get("/claims", c.listPaymentClaims);
router.put("/claims/:id/verify", c.verifyPaymentClaim);
router.put("/claims/:id/reject", c.rejectPaymentClaim);
router.get("/plans", c.getPlans);
router.post("/plans", c.createPlan);
router.put("/plans/:id", c.updatePlan);
router.get("/overview", c.getOverview);
router.get("/payments", c.getPayments);
router.post("/payments", c.recordPayment);
router.put("/payments/:id", c.rejectPaymentMutation);
router.delete("/payments/:id", c.rejectPaymentMutation);

module.exports = router;
