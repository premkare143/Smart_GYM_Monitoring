const router = require("express").Router();
const {
  login,
  me,
  logout,
  forgotQuestion,
  forgotReset,
  applyPasswordReset,
} = require("../controllers/authController");
const { protect } = require("../helper/auth");

router.post("/login", login);
router.post("/forgot/question", forgotQuestion);
router.post("/forgot/reset", forgotReset);
router.post("/apply-password-reset", applyPasswordReset);
router.get("/me", protect, me);
router.post("/logout", protect, logout);

module.exports = router;
