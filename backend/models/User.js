const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

// One collection for all roles (owner, trainer, dietitian, member).
// userId = mobile number for trainer/dietitian/member; custom string for owner.
const userSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, unique: true, trim: true }, // login ID
    password: { type: String, required: true, select: false },
    role: {
      type: String,
      enum: ["owner", "trainer", "dietitian", "member"],
      required: true,
    },
    name: { type: String, required: true, trim: true },
    surname: { type: String, trim: true },
    email: { type: String, trim: true, lowercase: true },
    mobile: { type: String, trim: true },
    gender: { type: String, enum: ["male", "female", "other"] },
    dob: Date,
    address: String,

    // ── Trainer / Dietitian shared ─────────────────────────────────────────
    professionalId: { type: String, trim: true },
    qualification: String,
    specialization: String,
    experience: Number,        // years
    experienceDetails: String, // previous workplace / role details
    joiningDate: Date,
    availability: String,      // e.g. "Mon-Sat 06:00-12:00"
    // false when the trainer/dietitian leaves the gym (triggers reassignment flow)
    isActive: { type: Boolean, default: true },
    // Staff can update their profile once; subsequent edits require Owner unlock
    profileLocked: { type: Boolean, default: false },

    // ── Dietitian-specific ────────────────────────────────────────────────
    // Auto-assignment rule: morning slot → morning/both; evening slot → evening/both
    shift: { type: String, enum: ["morning", "evening", "both"] },

    // ── Document metadata (file bytes stored in GridFS) ───────────────────
    documents: [
      {
        docType: {
          type: String,
          enum: ["certificate", "experience_letter", "qualification", "other"],
        },
        name: String,
        issuingOrg: String,
        certNumber: String,
        issueDate: Date,
        expiryDate: Date,
        gridfsFileId: mongoose.Schema.Types.ObjectId, // GridFS file _id
        originalName: String,
        mimeType: String,
        uploadedAt: { type: Date, default: Date.now },
      },
    ],

    // ── Password recovery (trainer / dietitian) ────────────────────────────
    securityQuestion: String,
    securityAnswer: { type: String, select: false }, // stored hashed
    resetAttempts: { type: Number, default: 0 },

    // ── Member: assignment ─────────────────────────────────────────────────
    assignedTrainer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    assignedDietitian: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    assignedTimeSlot: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "TimeSlot",
      default: null,
    },
    // Tracks where the member is in the assignment lifecycle
    assignmentStatus: {
      type: String,
      enum: [
        "active",               // trainer + dietitian assigned and active
        "pending_trainer",      // waiting for trainer selection / dietitian auto-assign
        "pending_dietitian",    // trainer selected, no dietitian matched yet
        "reassignment_pending", // existing trainer/dietitian went inactive
      ],
      default: "pending_trainer",
    },

    // ── Member: profile ────────────────────────────────────────────────────
    // true after member submits the profile form for the first time.
    // Flutter uses this to route: false → profile forms; true → dashboard.
    profileSubmitted: { type: Boolean, default: false },

    // Health (structured for ML readiness — no free-text blobs)
    height: Number,  // cm
    weight: Number,  // kg
    bodyFat: Number, // % (optional)
    fitnessLevel: {
      type: String,
      enum: ["beginner", "intermediate", "advanced"],
    },
    fitnessGoal: {
      type: String,
      enum: [
        "weight_loss",
        "weight_gain",
        "muscle_building",
        "general_fitness",
        "other",
      ],
    },
    fitnessGoalOther: String, // free text when goal = "other"
    workoutExperience: {
      type: String,
      enum: ["none", "less_than_1_year", "1_to_3_years", "more_than_3_years"],
    },
    dietPreference: {
      type: String,
      enum: ["vegetarian", "non_vegetarian", "vegan", "other"],
    },
    dietPreferenceOther: String,
    // Kept as strings (comma-separated or short text) for now; can be structured later
    medicalConditions: String,
    allergies: String,
    injuries: String,
    dietaryRestrictions: String,

    // ── Account status ─────────────────────────────────────────────────────
    status: { type: String, enum: ["active", "inactive"], default: "active" },
    isTemporaryPassword: { type: Boolean, default: false },
  },
  { timestamps: true },
);

userSchema.pre("save", async function () {
  if (this.isModified("password"))
    this.password = await bcrypt.hash(this.password, 10);
  if (this.isModified("securityAnswer") && this.securityAnswer)
    this.securityAnswer = await bcrypt.hash(
      String(this.securityAnswer).trim().toLowerCase(),
      10,
    );
});

userSchema.methods.matchPassword = function (plain) {
  return bcrypt.compare(plain, this.password);
};

userSchema.methods.matchAnswer = function (plain) {
  return bcrypt.compare(
    String(plain).trim().toLowerCase(),
    this.securityAnswer,
  );
};

userSchema.set("toJSON", {
  transform: (_doc, ret) => {
    delete ret.password;
    delete ret.securityAnswer;
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model("User", userSchema);
