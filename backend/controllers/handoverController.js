const HandoverRecord = require("../models/HandoverRecord");
const { asyncHandler, httpError } = require("../helper/utils");

// GET /api/handovers — Owner sees all; Trainer/Dietitian see only where they are fromStaffId or toStaffId
exports.listHandovers = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.user.role === "trainer" || req.user.role === "dietitian") {
    filter.kind = req.user.role;
    filter.$or = [{ fromStaffId: req.user._id }, { toStaffId: req.user._id }];
  } else if (req.user.role !== "owner") {
    throw httpError(403, "Access denied.");
  }
  if (req.query.memberId) filter.memberId = req.query.memberId;
  if (req.query.kind) filter.kind = req.query.kind;

  const records = await HandoverRecord.find(filter)
    .populate("memberId", "name surname userId")
    .populate("fromStaffId", "name surname role")
    .populate("toStaffId", "name surname role")
    .sort({ asOfDate: -1 });
  res.json({ count: records.length, handovers: records });
});

// GET /api/handovers/former-members — Staff reads their own former members
exports.listFormerMembers = asyncHandler(async (req, res) => {
  if (req.user.role !== "trainer" && req.user.role !== "dietitian") {
    throw httpError(403, "Only trainers and dietitians can view former members.");
  }
  const records = await HandoverRecord.find({
    kind: req.user.role,
    fromStaffId: req.user._id,
  })
    .populate("memberId", "name surname userId")
    .populate("toStaffId", "name surname")
    .sort({ asOfDate: -1 });
  res.json({ count: records.length, formerMembers: records });
});

// GET /api/handovers/:id — Read-only snapshot detail
exports.getHandoverDetail = asyncHandler(async (req, res) => {
  const rec = await HandoverRecord.findById(req.params.id)
    .populate("memberId", "name surname userId")
    .populate("fromStaffId", "name surname role")
    .populate("toStaffId", "name surname role");
  if (!rec) throw httpError(404, "Handover record not found");

  if (req.user.role === "owner") {
    return res.json({ handover: rec });
  }
  const isParticipant =
    String(rec.fromStaffId?._id || rec.fromStaffId) === String(req.user._id) ||
    String(rec.toStaffId?._id || rec.toStaffId) === String(req.user._id);
  if (!isParticipant) {
    throw httpError(403, "Access denied to this handover record.");
  }
  res.json({ handover: rec });
});

// Explicit immutable guard
exports.rejectMutation = asyncHandler(async (_req, _res) => {
  throw httpError(403, "Handover records are immutable read-only copies and cannot be edited or deleted.");
});
