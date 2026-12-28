const mongoose = require("mongoose");

const jobRunSchema = new mongoose.Schema(
  {
    jobName: { type: String, required: true },
    periodKey: { type: String, required: true },
    status: { type: String, enum: ["completed", "failed"], default: "completed" },
    summary: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

jobRunSchema.index({ jobName: 1, periodKey: 1 }, { unique: true });

module.exports = mongoose.model("JobRun", jobRunSchema);
