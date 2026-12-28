const mongoose = require("mongoose");

const announcementSchema = new mongoose.Schema(
  {
    senderId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    audience: { type: String, required: true }, // all_members, selected_members, my_members, morning, evening, due_soon, overdue
    title: { type: String, required: true },
    body: { type: String, required: true },
    priority: { type: String, enum: ["normal", "important"], default: "normal" },
    recipientCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Announcement", announcementSchema);
