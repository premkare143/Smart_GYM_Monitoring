const MembershipPlan = require("../models/MembershipPlan");
const Membership = require("../models/Membership");
const Payment = require("../models/Payment");
const PaymentClaim = require("../models/PaymentClaim");
const PaymentSettings = require("../models/PaymentSettings");
const Notification = require("../models/Notification");
const User = require("../models/User");
const { asyncHandler, httpError } = require("../helper/utils");
const { notify } = require("../helper/notify");
const {
  REMINDER_DAYS_BEFORE,
  GRACE_DAYS_AFTER_DUE,
  NO_MEMBERSHIP_GRACE_DAYS,
  PAYMENT_METHODS,
  DEFAULT_PLANS,
} = require("../config/membership");

const DAY_MS = 24 * 60 * 60 * 1000;

function formatMethodLabel(payment) {
  if (!payment) return "N/A";
  const m = String(payment.method || "").toUpperCase().replace("_", " ");
  return payment.methodDetail ? `${m} (${payment.methodDetail})` : m;
}

function startOfDayUTC(d) {
  const dt = new Date(d);
  return Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth(), dt.getUTCDate());
}

/**
 * Exact day-level calculation (no off-by-one):
 * - daysLeft = endDay - todayDay
 * - 1..5 days left  => "Due soon"
 * - 0..-5 days left => "Overdue" (last grace day is STILL Active/Overdue, graceDaysLeft = 5 + daysLeft)
 * - < -5 days left  => "Deactivated"
 */
function computeStatusFromEndDate(endDate, nowDate = new Date()) {
  const todayDay = startOfDayUTC(nowDate);
  const endDay = startOfDayUTC(endDate);
  const daysLeft = Math.round((endDay - todayDay) / DAY_MS);
  const deactivationDate = new Date(endDay + GRACE_DAYS_AFTER_DUE * DAY_MS);
  const graceDaysLeft = Math.max(0, GRACE_DAYS_AFTER_DUE + daysLeft);

  if (daysLeft < -GRACE_DAYS_AFTER_DUE) {
    return { status: "Deactivated", daysLeft, graceDaysLeft: 0, deactivationDate };
  }
  if (daysLeft <= 0) {
    return { status: "Overdue", daysLeft, graceDaysLeft, deactivationDate };
  }
  if (daysLeft <= REMINDER_DAYS_BEFORE) {
    return { status: "Due soon", daysLeft, graceDaysLeft: GRACE_DAYS_AFTER_DUE, deactivationDate };
  }
  return { status: "Active", daysLeft, graceDaysLeft: GRACE_DAYS_AFTER_DUE, deactivationDate };
}

function buildBannerText(status, endDate, daysLeft, graceDaysLeft, deactivationDate, lastPayment) {
  const dueStr = new Date(endDate).toLocaleDateString("en-IN");
  const deactStr = new Date(deactivationDate).toLocaleDateString("en-IN");
  const lastStr = lastPayment
    ? ` Last paid by ${formatMethodLabel(lastPayment)} on ${new Date(lastPayment.paidOn).toLocaleDateString("en-IN")}.`
    : "";

  if (status === "Due soon") {
    return `Your payment is due on ${dueStr} (in ${daysLeft} days). Please pay to keep your account active.${lastStr}`;
  }
  if (status === "Overdue") {
    if (daysLeft === 0) {
      return `Payment due today (${dueStr}). Please pay within ${GRACE_DAYS_AFTER_DUE} more days. Your account will be deactivated on ${deactStr} if payment is not received.${lastStr}`;
    }
    return `Payment overdue. Please pay within ${graceDaysLeft} more days. Your account will be deactivated on ${deactStr} if payment is not received.${lastStr}`;
  }
  if (status === "Deactivated") {
    return "Membership expired. Please pay at the gym to reactivate.";
  }
  return null;
}

async function ensureDefaultPlans() {
  const count = await MembershipPlan.countDocuments();
  if (count === 0) {
    await MembershipPlan.insertMany(DEFAULT_PLANS);
  }
}

async function ensurePaymentSettings() {
  let settings = await PaymentSettings.findOne({});
  if (!settings) {
    settings = await PaymentSettings.create({ methods: PAYMENT_METHODS, note: "" });
  }
  return settings;
}

async function sendDailyReminderIfMissing(memberId, type, title, body, relatedId) {
  const todayStart = new Date(startOfDayUTC(new Date()));
  const exists = await Notification.exists({
    userId: memberId,
    type,
    createdAt: { $gte: todayStart },
  });
  if (!exists) {
    await notify({ userId: memberId, role: "member", type, title, body, relatedId });
  }
}

async function syncAllMembershipStatuses() {
  const memberships = await Membership.find({}).populate("lastPaymentId");
  let deactivatedCount = 0;
  for (const m of memberships) {
    const info = computeStatusFromEndDate(m.endDate);
    if (m.status !== info.status) {
      m.status = info.status;
      if (info.status === "Deactivated" && !m.deactivatedAt) {
        m.deactivatedAt = new Date();
        deactivatedCount++;
        await User.findByIdAndUpdate(m.memberId, { $set: { isActive: false } });
      }
      await m.save();
    }
    const banner = buildBannerText(
      info.status,
      m.endDate,
      info.daysLeft,
      info.graceDaysLeft,
      info.deactivationDate,
      m.lastPaymentId
    );
    if (banner) {
      const type =
        info.status === "Due soon"
          ? "payment_due_soon"
          : info.status === "Overdue"
          ? "payment_overdue"
          : "membership_deactivated";
      const title =
        info.status === "Due soon"
          ? "Payment due soon"
          : info.status === "Overdue"
          ? "Payment overdue"
          : "Membership deactivated";
      await sendDailyReminderIfMissing(m.memberId, type, title, banner, m._id);
    }
  }
  return { checked: memberships.length, deactivatedCount };
}

async function nextReceiptNo() {
  const last = await Payment.findOne({}).sort({ createdAt: -1 }).select("receiptNo");
  let n = 1;
  if (last?.receiptNo) {
    const match = String(last.receiptNo).match(/(\d+)$/);
    if (match) n = parseInt(match[1], 10) + 1;
  }
  return `SG-${new Date().getFullYear()}-${String(n).padStart(5, "0")}`;
}

async function recordPaymentInternal({ memberId, planId, amount, method, methodDetail, paidOn, referenceNote, recordedBy, verifiedBy = null }) {
  const member = await User.findById(memberId);
  if (!member || member.role !== "member") throw httpError(404, "Member not found");

  const plan = await MembershipPlan.findById(planId);
  if (!plan) throw httpError(404, "Membership plan not found");

  const sixtySecAgo = new Date(Date.now() - 60 * 1000);
  const dup = await Payment.findOne({
    memberId,
    planId,
    amount: Number(amount),
    method,
    createdAt: { $gte: sixtySecAgo },
  });
  if (dup) {
    throw httpError(409, `Duplicate payment detected (receipt ${dup.receiptNo}). Please wait a moment.`);
  }

  const payDate = paidOn ? new Date(paidOn) : new Date();
  let membership = await Membership.findOne({ memberId });
  const baseDate =
    membership && new Date(membership.endDate).getTime() > payDate.getTime()
      ? new Date(membership.endDate)
      : payDate;

  const periodStart = baseDate;
  const periodEnd = new Date(baseDate.getTime() + plan.durationDays * DAY_MS);
  const receiptNo = await nextReceiptNo();

  const payment = await Payment.create({
    memberId,
    planId,
    amount: Number(amount),
    method,
    methodDetail: methodDetail || "",
    paidOn: payDate,
    periodStart,
    periodEnd,
    referenceNote: referenceNote || "",
    receiptNo,
    recordedBy,
    verifiedBy,
  });

  if (!membership) {
    membership = await Membership.create({
      memberId,
      planId,
      startDate: periodStart,
      endDate: periodEnd,
      status: "Active",
      lastPaymentId: payment._id,
      deactivatedAt: null,
    });
  } else {
    membership.planId = planId;
    membership.endDate = periodEnd;
    membership.status = "Active";
    membership.lastPaymentId = payment._id;
    membership.deactivatedAt = null;
    await membership.save();
  }

  if (!member.isActive) {
    member.isActive = true;
    await member.save();
  }

  await notify({
    userId: memberId,
    role: "member",
    type: "payment_received",
    title: "Payment received",
    body: `Payment of Rs.${amount} (${formatMethodLabel(payment)}) received. Receipt ${receiptNo}. Next payment date: ${periodEnd.toLocaleDateString("en-IN")}.`,
    relatedId: payment._id,
  });

  return { payment, membership };
}

// ── Member endpoints ──────────────────────────────────────────────────────────

exports.getMyMembership = asyncHandler(async (req, res) => {
  const memberId = req.user._id;
  const membership = await Membership.findOne({ memberId })
    .populate("planId", "name durationDays fee")
    .populate("lastPaymentId");
  const payments = await Payment.find({ memberId })
    .populate("planId", "name durationDays")
    .sort({ paidOn: -1, createdAt: -1 });
  const claims = await PaymentClaim.find({ memberId })
    .populate("planId", "name durationDays fee")
    .sort({ createdAt: -1 });
  const settings = await ensurePaymentSettings();

  if (!membership) {
    const member = await User.findById(memberId).select("createdAt");
    const createdMs = member?.createdAt ? new Date(member.createdAt).getTime() : Date.now();
    const graceEnd = new Date(createdMs + NO_MEMBERSHIP_GRACE_DAYS * DAY_MS);
    return res.json({
      membership: null,
      status: "No membership yet",
      nextPaymentDate: null,
      graceEndsAt: graceEnd,
      daysLeft: Math.ceil((graceEnd.getTime() - Date.now()) / DAY_MS),
      lastPayment: payments[0] || null,
      banner: null,
      paymentMethods: settings.methods.filter((m) => m.enabled),
      payments,
      claims,
    });
  }

  const info = computeStatusFromEndDate(membership.endDate);
  if (membership.status !== info.status) {
    membership.status = info.status;
    if (info.status === "Deactivated" && !membership.deactivatedAt) {
      membership.deactivatedAt = new Date();
      await User.findByIdAndUpdate(memberId, { $set: { isActive: false } });
    }
    await membership.save();
  }

  const lastPayment = membership.lastPaymentId || payments[0] || null;
  const banner = buildBannerText(
    info.status,
    membership.endDate,
    info.daysLeft,
    info.graceDaysLeft,
    info.deactivationDate,
    lastPayment
  );

  res.json({
    membership,
    status: info.status,
    nextPaymentDate: membership.endDate,
    deactivationDate: info.deactivationDate,
    daysLeft: info.daysLeft,
    graceDaysLeft: info.graceDaysLeft,
    lastPayment,
    banner,
    paymentMethods: settings.methods.filter((m) => m.enabled),
    payments,
    claims,
  });
});

exports.getPublicPaymentSettings = asyncHandler(async (_req, res) => {
  const settings = await ensurePaymentSettings();
  res.json({ methods: settings.methods.filter((m) => m.enabled), note: settings.note });
});

exports.createPaymentClaim = asyncHandler(async (req, res) => {
  const memberId = req.user._id;
  const existing = await PaymentClaim.findOne({ memberId, status: "Pending" });
  if (existing) {
    return res.status(409).json({ message: "You already have a pending payment claim.", claim: existing });
  }
  const { planId, method, methodDetail, amount, paidOn, referenceNote } = req.body;
  if (!planId || !method || amount === undefined) {
    throw httpError(400, "planId, method, and amount are required");
  }
  const claim = await PaymentClaim.create({
    memberId,
    planId,
    method,
    methodDetail: methodDetail || "",
    amount: Number(amount),
    paidOn: paidOn ? new Date(paidOn) : new Date(),
    referenceNote: referenceNote || "",
    status: "Pending",
  });
  const owner = await User.findOne({ role: "owner" }).select("_id");
  if (owner) {
    await notify({
      userId: owner._id,
      role: "owner",
      type: "payment_claim",
      title: "New payment claim",
      body: `Payment claim of Rs.${amount} (${method}${methodDetail ? ": " + methodDetail : ""}) submitted.`,
      relatedId: claim._id,
    });
  }
  res.status(201).json({ claim });
});

// ── Owner endpoints ───────────────────────────────────────────────────────────

exports.getPaymentSettings = asyncHandler(async (_req, res) => {
  const settings = await ensurePaymentSettings();
  res.json({ settings });
});

exports.updatePaymentSettings = asyncHandler(async (req, res) => {
  const settings = await ensurePaymentSettings();
  if (Array.isArray(req.body.methods)) settings.methods = req.body.methods;
  if (req.body.note !== undefined) settings.note = req.body.note;
  await settings.save();
  res.json({ settings });
});

exports.listPaymentClaims = asyncHandler(async (req, res) => {
  const filter = req.query.status ? { status: req.query.status } : {};
  const claims = await PaymentClaim.find(filter)
    .populate("memberId", "name surname userId")
    .populate("planId", "name durationDays fee")
    .sort({ createdAt: -1 });
  res.json({ count: claims.length, claims });
});

exports.verifyPaymentClaim = asyncHandler(async (req, res) => {
  const claim = await PaymentClaim.findById(req.params.id);
  if (!claim) throw httpError(404, "Payment claim not found");
  if (claim.status !== "Pending") throw httpError(400, "Claim is already decided.");

  const { payment, membership } = await recordPaymentInternal({
    memberId: claim.memberId,
    planId: claim.planId,
    amount: claim.amount,
    method: claim.method,
    methodDetail: claim.methodDetail,
    paidOn: claim.paidOn,
    referenceNote: claim.referenceNote || "Verified claim",
    recordedBy: req.user._id,
    verifiedBy: req.user._id,
  });

  claim.status = "Verified";
  claim.decidedBy = req.user._id;
  claim.decidedAt = new Date();
  claim.decisionNote = req.body.decisionNote || "Verified by Owner";
  claim.paymentId = payment._id;
  await claim.save();

  res.json({ claim, payment, membership });
});

exports.rejectPaymentClaim = asyncHandler(async (req, res) => {
  const claim = await PaymentClaim.findById(req.params.id);
  if (!claim) throw httpError(404, "Payment claim not found");
  if (claim.status !== "Pending") throw httpError(400, "Claim is already decided.");
  if (!req.body.decisionNote || !String(req.body.decisionNote).trim()) {
    throw httpError(400, "Rejection note is required.");
  }

  claim.status = "Rejected";
  claim.decidedBy = req.user._id;
  claim.decidedAt = new Date();
  claim.decisionNote = String(req.body.decisionNote).trim();
  await claim.save();

  await notify({
    userId: claim.memberId,
    role: "member",
    type: "payment_claim_rejected",
    title: "Payment claim rejected",
    body: `Your payment claim was rejected: ${claim.decisionNote}`,
    relatedId: claim._id,
  });

  res.json({ claim });
});

exports.getPlans = asyncHandler(async (_req, res) => {
  await ensureDefaultPlans();
  const plans = await MembershipPlan.find({}).sort({ durationDays: 1 });
  res.json({ count: plans.length, plans });
});

exports.createPlan = asyncHandler(async (req, res) => {
  const { name, durationDays, fee } = req.body;
  if (!name || !durationDays || fee === undefined) {
    throw httpError(400, "name, durationDays, and fee are required");
  }
  const plan = await MembershipPlan.create({ name, durationDays: Number(durationDays), fee: Number(fee), isActive: true });
  res.status(201).json({ plan });
});

exports.updatePlan = asyncHandler(async (req, res) => {
  const plan = await MembershipPlan.findById(req.params.id);
  if (!plan) throw httpError(404, "Plan not found");
  const { name, durationDays, fee, isActive } = req.body;
  if (name !== undefined) plan.name = name;
  if (durationDays !== undefined) plan.durationDays = Number(durationDays);
  if (fee !== undefined) plan.fee = Number(fee);
  if (isActive !== undefined) plan.isActive = Boolean(isActive);
  await plan.save();
  res.json({ plan });
});

exports.getOverview = asyncHandler(async (req, res) => {
  await syncAllMembershipStatuses();
  const statusFilter = req.query.status;
  const query = statusFilter ? { status: statusFilter } : {};
  const memberships = await Membership.find(query)
    .populate("memberId", "name surname userId mobile isActive")
    .populate("planId", "name durationDays fee")
    .populate("lastPaymentId")
    .sort({ endDate: 1 });

  const enriched = memberships.map((m) => {
    const info = computeStatusFromEndDate(m.endDate);
    return {
      ...m.toJSON(),
      daysLeft: info.daysLeft,
      graceDaysLeft: info.graceDaysLeft,
      deactivationDate: info.deactivationDate,
      lastPaymentMethod: formatMethodLabel(m.lastPaymentId),
    };
  });

  const counts = {
    Active: await Membership.countDocuments({ status: "Active" }),
    "Due soon": await Membership.countDocuments({ status: "Due soon" }),
    Overdue: await Membership.countDocuments({ status: "Overdue" }),
    Deactivated: await Membership.countDocuments({ status: "Deactivated" }),
  };

  res.json({ counts, memberships: enriched });
});

exports.getPayments = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.memberId) filter.memberId = req.query.memberId;
  if (req.query.method) filter.method = req.query.method;
  const payments = await Payment.find(filter)
    .populate("memberId", "name surname userId")
    .populate("planId", "name durationDays")
    .populate("recordedBy", "name surname")
    .sort({ paidOn: -1, createdAt: -1 });
  res.json({ count: payments.length, payments });
});

exports.recordPayment = asyncHandler(async (req, res) => {
  const { memberId, planId, amount, method, methodDetail, paidOn, referenceNote } = req.body;
  if (!memberId || !planId || amount === undefined || !method) {
    throw httpError(400, "memberId, planId, amount, and method are required");
  }
  const result = await recordPaymentInternal({
    memberId,
    planId,
    amount,
    method,
    methodDetail,
    paidOn,
    referenceNote,
    recordedBy: req.user._id,
  });
  res.status(201).json(result);
});

exports.rejectPaymentMutation = asyncHandler(async (_req, _res) => {
  throw httpError(403, "Payments are immutable and cannot be edited or deleted. Record a new correction payment with a note.");
});

exports.ensureDefaultPlans = ensureDefaultPlans;
exports.ensurePaymentSettings = ensurePaymentSettings;
exports.syncAllMembershipStatuses = syncAllMembershipStatuses;
exports.computeStatusFromEndDate = computeStatusFromEndDate;
exports.buildBannerText = buildBannerText;
