const { MIN_REASON_LENGTH, MAX_REASON_LENGTH, MIN_REJECT_NOTE_LENGTH } = require("../config/gym");
const { httpError } = require("./utils");

function validateReason(reason) {
  const trimmed = String(reason || "").trim();
  if (trimmed.length < MIN_REASON_LENGTH || !/[a-zA-Z]/.test(trimmed)) {
    throw httpError(400, "Please write a short reason (at least 10 characters).");
  }
  if (trimmed.length > MAX_REASON_LENGTH) {
    throw httpError(400, `Reason cannot exceed ${MAX_REASON_LENGTH} characters.`);
  }
  return trimmed;
}

function validateRejectNote(note) {
  const trimmed = String(note || "").trim();
  if (trimmed.length < MIN_REJECT_NOTE_LENGTH || !/[a-zA-Z]/.test(trimmed)) {
    throw httpError(400, "Please write a short rejection note (at least 5 characters).");
  }
  return trimmed;
}

module.exports = { validateReason, validateRejectNote };
