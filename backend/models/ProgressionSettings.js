const mongoose = require("mongoose");

const progressionSettingsSchema = new mongoose.Schema(
  {
    memberId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    autoProgression: { type: Boolean, default: true },
    heldExercises: [{ type: String }], // exerciseIds
    trainerSetUntil: { type: mongoose.Schema.Types.Mixed, default: {} }, // { exerciseId: ISO date }
    ceilingOverrides: { type: mongoose.Schema.Types.Mixed, default: {} }, // { exerciseId: { setsMax, repsMax } }
    lastHealthVersionChecked: { type: Number, default: 1 },
  },
  { timestamps: true }
);

module.exports = mongoose.model("ProgressionSettings", progressionSettingsSchema);
