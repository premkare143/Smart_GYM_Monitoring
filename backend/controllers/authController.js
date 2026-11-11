const User = require("../models/User");
const PasswordResetRequest = require("../models/PasswordResetRequest");
const { asyncHandler, httpError, signToken } = require("../helper/utils");

const MAX_ATTEMPTS = 5;

exports.login = asyncHandler(async (req, res) => {
  const { userId, password } = req.body;
  if (!userId || !password)
    throw httpError(400, "userId and password are required");

  const user = await User.findOne({ userId: String(userId).trim() }).select(
    "+password",
  );
  if (!user || !(await user.matchPassword(password)))
    throw httpError(401, "Invalid ID or password");
  if (user.status !== "active")
    throw httpError(403, "Account is inactive. Contact the owner.");

  res.json({ token: signToken(user), user });
});

exports.me = (req, res) => res.json({ user: req.user });

// JWT is stateless: the client deletes its token on logout.
exports.logout = (_req, res) => res.json({ message: "Logged out" });

// Forgot password, step 1: get the security question for a mobile number
exports.forgotQuestion = asyncHandler(async (req, res) => {
  const user = await User.findOne({
    userId: String(req.body.userId || "").trim(),
  });
  if (!user || user.status !== "active" || !user.securityQuestion)
    throw httpError(
      404,
      "Password recovery is not available for this number. Contact the owner.",
    );
  res.json({ securityQuestion: user.securityQuestion });
});

// Forgot password, step 2: answer the question and set a new password
exports.forgotReset = asyncHandler(async (req, res) => {
  const { userId, answer, newPassword } = req.body;
  if (!userId || !answer || !newPassword || newPassword.length < 6)
    throw httpError(
      400,
      "userId, answer and newPassword (min 6 characters) are required",
    );

  const user = await User.findOne({ userId: String(userId).trim() }).select(
    "+securityAnswer",
  );
  if (!user || user.status !== "active" || !user.securityAnswer)
    throw httpError(
      404,
      "Password recovery is not available for this number. Contact the owner.",
    );
  if (user.resetAttempts >= MAX_ATTEMPTS)
    throw httpError(
      403,
      "Too many wrong answers. Contact the owner to reset your password.",
    );

  if (!(await user.matchAnswer(answer))) {
    user.resetAttempts += 1;
    await user.save();
    throw httpError(401, "Incorrect answer");
  }

  user.password = newPassword;
  user.resetAttempts = 0;
  await user.save();
  res.json({ message: "Password changed" });
});

// Member/Staff submits a formal application for password reset to Owner
exports.applyPasswordReset = asyncHandler(async (req, res) => {
  const { userId, reason } = req.body;
  if (!userId) throw httpError(400, "userId is required");

  const user = await User.findOne({ userId: String(userId).trim() });
  if (!user) throw httpError(404, "User not found with this mobile ID");

  // Check if there is already a pending request
  const existingPending = await PasswordResetRequest.findOne({
    user: user._id,
    status: "pending",
  });
  if (existingPending) {
    return res.status(200).json({
      message:
        "A password reset application is already pending review with the Owner.",
      requestId: existingPending._id,
    });
  }

  const request = await PasswordResetRequest.create({
    user: user._id,
    userId: user.userId,
    role: user.role,
    reason: reason || "User requested password reset via system application.",
    status: "pending",
  });

  res.status(201).json({
    message: "Password reset application submitted successfully to Owner.",
    requestId: request._id,
  });
});

