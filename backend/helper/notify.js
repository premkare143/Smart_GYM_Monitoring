const Notification = require("../models/Notification");

async function notify({
  userId,
  role,
  type,
  title,
  body,
  relatedType = null,
  relatedId = null,
  dedupeKey = null,
  priority = "normal",
}) {
  try {
    if (!userId || !role) return null;
    if (dedupeKey) {
      const existing = await Notification.findOne({ userId, dedupeKey });
      if (existing) return existing;
    }
    return await Notification.create({
      userId,
      role,
      type,
      title,
      body,
      relatedType,
      relatedId,
      dedupeKey,
      priority,
    });
  } catch (err) {
    if (err?.code === 11000) return null; // duplicate dedupeKey safely ignored
    return null;
  }
}

module.exports = { notify };
