const Notification = require("../models/Notification");
const Announcement = require("../models/Announcement");
const User = require("../models/User");
const Membership = require("../models/Membership");
const { notify } = require("../helper/notify");
const { asyncHandler, httpError } = require("../helper/utils");

exports.listNotifications = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20));
  const skip = (page - 1) * limit;
  const filter = { userId: req.user._id, deletedAt: null };
  if (req.query.unread === "true") filter.readAt = null;

  const [items, total, unreadCount] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Notification.countDocuments(filter),
    Notification.countDocuments({ userId: req.user._id, deletedAt: null, readAt: null }),
  ]);

  res.json({ page, limit, total, unreadCount, notifications: items });
});

exports.getSince = asyncHandler(async (req, res) => {
  const filter = { userId: req.user._id, deletedAt: null };
  if (req.query.cursor) {
    const dt = new Date(req.query.cursor);
    if (!isNaN(dt.getTime())) filter.createdAt = { $gt: dt };
  }
  const items = await Notification.find(filter).sort({ createdAt: 1 }).limit(50);
  const unreadCount = await Notification.countDocuments({ userId: req.user._id, deletedAt: null, readAt: null });
  const nextCursor = items.length ? items[items.length - 1].createdAt : req.query.cursor || new Date();
  res.json({ count: items.length, unreadCount, nextCursor, notifications: items });
});

exports.getUnreadCount = asyncHandler(async (req, res) => {
  const unreadCount = await Notification.countDocuments({ userId: req.user._id, deletedAt: null, readAt: null });
  res.json({ unreadCount });
});

exports.markOneRead = asyncHandler(async (req, res) => {
  const doc = await Notification.findOneAndUpdate(
    { _id: req.params.id, userId: req.user._id, deletedAt: null },
    { $set: { readAt: new Date() } },
    { new: true }
  );
  if (!doc) throw httpError(404, "Notification not found");
  res.json({ notification: doc });
});

exports.markAllRead = asyncHandler(async (req, res) => {
  const result = await Notification.updateMany(
    { userId: req.user._id, deletedAt: null, readAt: null },
    { $set: { readAt: new Date() } }
  );
  res.json({ updated: result.modifiedCount });
});

exports.softDeleteOne = asyncHandler(async (req, res) => {
  const doc = await Notification.findOneAndUpdate(
    { _id: req.params.id, userId: req.user._id },
    { $set: { deletedAt: new Date() } },
    { new: true }
  );
  if (!doc) throw httpError(404, "Notification not found");
  res.json({ message: "Deleted" });
});

// O3: Owner / Trainer / Dietitian announcements
exports.createAnnouncement = asyncHandler(async (req, res) => {
  if (!["owner", "trainer", "dietitian"].includes(req.user.role)) {
    throw httpError(403, "Members cannot send announcements.");
  }
  const { audience, memberIds, title, body, priority } = req.body;
  if (!title || !String(title).trim() || !body || !String(body).trim()) {
    throw httpError(400, "Title and message body are required.");
  }

  // Rate limit: 20 announcements per hour
  const oneHourAgo = new Date(Date.now() - 3600 * 1000);
  const recentCount = await Announcement.countDocuments({ senderId: req.user._id, createdAt: { $gte: oneHourAgo } });
  if (recentCount >= 20) {
    throw httpError(429, "Rate limit exceeded (max 20 announcements per hour).");
  }

  let recipients = [];
  if (req.user.role === "trainer" || req.user.role === "dietitian") {
    const field = req.user.role === "trainer" ? "assignedTrainer" : "assignedDietitian";
    if (Array.isArray(memberIds) && memberIds.length) {
      recipients = await User.find({ _id: { $in: memberIds }, role: "member", [field]: req.user._id }).select("_id");
      if (recipients.length !== memberIds.length) {
        throw httpError(403, "You can only message your own assigned members.");
      }
    } else {
      recipients = await User.find({ role: "member", [field]: req.user._id, isActive: { $ne: false } }).select("_id");
    }
  } else {
    // Owner audiences
    if (audience === "selected_members" && Array.isArray(memberIds)) {
      recipients = await User.find({ _id: { $in: memberIds }, role: "member" }).select("_id");
    } else if (audience === "morning") {
      recipients = await User.find({ role: "member", shiftPeriod: /morning/i }).select("_id");
    } else if (audience === "evening") {
      recipients = await User.find({ role: "member", shiftPeriod: /evening/i }).select("_id");
    } else if (audience === "due_soon" || audience === "overdue") {
      const st = audience === "due_soon" ? "Due soon" : "Overdue";
      const ms = await Membership.find({ status: st }).select("memberId");
      recipients = ms.map((m) => ({ _id: m.memberId }));
    } else {
      recipients = await User.find({ role: "member" }).select("_id");
    }
  }

  const ann = await Announcement.create({
    senderId: req.user._id,
    audience: req.user.role === "owner" ? (audience || "all_members") : "my_members",
    title: String(title).trim(),
    body: String(body).trim(),
    priority: priority === "important" ? "important" : "normal",
    recipientCount: recipients.length,
  });

  for (const r of recipients) {
    await notify({
      userId: r._id,
      role: "member",
      type: "announcement",
      title: ann.title,
      body: ann.body,
      relatedType: "announcement",
      relatedId: ann._id,
      dedupeKey: `announcement:${ann._id}`,
      priority: ann.priority,
    });
  }

  res.status(201).json({ announcement: ann, recipientCount: recipients.length });
});

exports.listAnnouncements = asyncHandler(async (req, res) => {
  if (!["owner", "trainer", "dietitian"].includes(req.user.role)) {
    throw httpError(403, "Access denied.");
  }
  const filter = req.user.role === "owner" ? {} : { senderId: req.user._id };
  const items = await Announcement.find(filter).sort({ createdAt: -1 }).limit(50);
  res.json({ count: items.length, announcements: items });
});
