const crypto = require("crypto");
const jwt = require("jsonwebtoken");

exports.asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

exports.httpError = (status, message) =>
  Object.assign(new Error(message), { status });

exports.signToken = (user) =>
  jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "1d",
  });

// Copy only allowed keys from an object
exports.pick = (obj, keys) =>
  keys.reduce(
    (acc, k) => (obj[k] !== undefined ? { ...acc, [k]: obj[k] } : acc),
    {},
  );

// Random 8-character password (no look-alike characters like 0/O, 1/l/I)
exports.generatePassword = (length = 8) => {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
  return Array.from(
    { length },
    () => chars[crypto.randomInt(chars.length)],
  ).join("");
};
