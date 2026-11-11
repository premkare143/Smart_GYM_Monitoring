const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { asyncHandler, httpError } = require("./utils");

// Verifies JWT and attaches req.user
exports.protect = asyncHandler(async (req, _res, next) => {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) throw httpError(401, "Not authenticated");

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    throw httpError(401, "Invalid or expired token");
  }

  const user = await User.findById(decoded.id);
  if (!user || user.status !== "active")
    throw httpError(401, "Account not found or inactive");
  req.user = user;
  next();
});

// Role-based access: authorize('owner'), authorize('trainer','dietitian')
exports.authorize =
  (...roles) =>
  (req, _res, next) =>
    roles.includes(req.user.role)
      ? next()
      : next(httpError(403, "Access denied for your role"));
