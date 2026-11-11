require("dotenv").config({ path: __dirname + "/.env" });
const mongoose = require("mongoose");
const connectDB = require("./database");
const User = require("./models/User");
const TimeSlot = require("./models/TimeSlot");
const WorkoutPlan = require("./models/WorkoutPlan");
const DietPlan = require("./models/DietPlan");
const ChangeRequest = require("./models/ChangeRequest");
const AssignmentHistory = require("./models/AssignmentHistory");
const PasswordResetRequest = require("./models/PasswordResetRequest");
const WorkoutSuggestion = require("./models/WorkoutSuggestion");

async function resetAndSeed() {
  await connectDB();
  console.log("Connected to MongoDB for clean seed.");

  // Clear all data
  await Promise.all([
    User.deleteMany({}),
    TimeSlot.deleteMany({}),
    WorkoutPlan.deleteMany({}),
    DietPlan.deleteMany({}),
    ChangeRequest.deleteMany({}),
    AssignmentHistory.deleteMany({}),
    PasswordResetRequest.deleteMany({}),
    WorkoutSuggestion.deleteMany({}),
  ]);
  console.log("✓ All existing collections cleared completely.");

  // 1. Seed Owner
  const owner = await User.create({
    userId: "owner",
    password: "Owner@123",
    role: "owner",
    name: "Gym",
    surname: "Owner",
    email: "owner@smartgym.local",
    mobile: "9000000000",
  });
  console.log("✓ Owner created: owner / Owner@123");

  // 2. Seed Trainer 1 (Strength & Conditioning)
  const trainer1 = await User.create({
    userId: "9876543210",
    mobile: "9876543210",
    password: "Trainer@123",
    role: "trainer",
    name: "Vikram",
    surname: "Rathore",
    gender: "male",
    email: "vikram.trainer@smartgym.local",
    specialization: "Strength & Conditioning",
    qualification: "ACE Certified Personal Trainer (CPT)",
    experience: 6,
    experienceDetails: "6+ years training elite athletes in powerlifting, hypertrophy, and functional strength conditioning.",
    shift: "morning",
    availability: "06:00 AM - 12:00 PM",
    securityQuestion: "What is your favourite food?",
    securityAnswer: "oats",
  });

  // Seed Trainer 2 (Weight Loss & HIIT)
  const trainer2 = await User.create({
    userId: "9876543211",
    mobile: "9876543211",
    password: "Trainer@123",
    role: "trainer",
    name: "Ananya",
    surname: "Deshmukh",
    gender: "female",
    email: "ananya.trainer@smartgym.local",
    specialization: "Weight Loss & HIIT",
    qualification: "CrossFit Level 2 Coach",
    experience: 4,
    experienceDetails: "4+ years coaching high-intensity metabolic training, endurance conditioning, and fat-loss programs.",
    shift: "evening",
    availability: "04:00 PM - 10:00 PM",
    securityQuestion: "What is your favourite food?",
    securityAnswer: "salad",
  });

  // 3. Seed Dietitian 1 (Sports & Athletic Nutrition)
  const dietitian1 = await User.create({
    userId: "9876543220",
    mobile: "9876543220",
    password: "Dietitian@123",
    role: "dietitian",
    name: "Pooja",
    surname: "Iyer",
    gender: "female",
    email: "pooja.diet@smartgym.local",
    specialization: "Sports & Athletic Nutrition",
    qualification: "M.Sc. Clinical Nutrition & Dietetics",
    experience: 5,
    shift: "morning",
    availability: "07:00 AM - 01:00 PM",
    securityQuestion: "What was the name of your first school?",
    securityAnswer: "st mary",
  });

  // Seed Dietitian 2 (Clinical & Metabolic Nutrition)
  const dietitian2 = await User.create({
    userId: "9876543221",
    mobile: "9876543221",
    password: "Dietitian@123",
    role: "dietitian",
    name: "Dr. Rohan",
    surname: "Mehta",
    gender: "male",
    email: "rohan.diet@smartgym.local",
    specialization: "Clinical & Metabolic Nutrition",
    qualification: "Registered Dietitian (RD), Ph.D. Nutrition",
    experience: 8,
    shift: "evening",
    availability: "03:00 PM - 09:00 PM",
    securityQuestion: "In which city were you born?",
    securityAnswer: "mumbai",
  });

  // 4. TimeSlots for Trainer 1 (Morning) & Trainer 2 (Evening)
  const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  for (const day of days) {
    await TimeSlot.create({
      trainer: trainer1._id,
      day,
      startTime: "07:00 AM",
      endTime: "08:00 AM",
      shift: "morning",
      isBooked: false,
      isActive: true,
    });
    await TimeSlot.create({
      trainer: trainer1._id,
      day,
      startTime: "08:00 AM",
      endTime: "09:00 AM",
      shift: "morning",
      isBooked: false,
      isActive: true,
    });

    // Evening Slots for Trainer 2
    await TimeSlot.create({
      trainer: trainer2._id,
      day,
      startTime: "05:00 PM",
      endTime: "06:00 PM",
      shift: "evening",
      isBooked: false,
      isActive: true,
    });
    await TimeSlot.create({
      trainer: trainer2._id,
      day,
      startTime: "06:00 PM",
      endTime: "07:00 PM",
      shift: "evening",
      isBooked: false,
      isActive: true,
    });
  }

  // 5. Seed Member
  const member = await User.create({
    userId: "9876543230",
    mobile: "9876543230",
    password: "Member@123",
    role: "member",
    name: "Arjun",
    surname: "Verma",
    gender: "male",
    email: "arjun.verma@example.com",
    dob: new Date("1999-04-12"),
    height: 176,
    weight: 74,
    bodyFat: 18,
    fitnessLevel: "beginner",
    fitnessGoal: "muscle_building",
    workoutExperience: "less_than_1_year",
    dietPreference: "non_vegetarian",
    medicalConditions: "None (Medically Fit)",
    injuries: "Lower Back Pain",
    allergies: "None",
    profileSubmitted: true,
    assignedTrainer: trainer1._id,
    assignedDietitian: dietitian1._id,
    assignmentStatus: "active",
  });

  // 6. Seed an AI Workout Suggestion reviewed by Trainer 1 for Member Arjun
  await WorkoutSuggestion.create({
    member: member._id,
    trainer: trainer1._id,
    status: "approved",
    aiSplitType: "Foundation Push / Pull / Legs Split",
    contraindicationsApplied: [
      "Lower Back Protection: Substituted spinal loading with chest-supported dumbbell row & guided leg press.",
    ],
    suggestedSchedule: [
      {
        day: "Monday",
        focus: "Push (Chest & Triceps)",
        exercises: [
          { name: "Flat Dumbbell Bench Press", targetMuscle: "Chest", equipment: "Dumbbells, Flat Bench", sets: 4, reps: 10, restSeconds: 75, notes: "Controlled descent" },
          { name: "Incline Dumbbell Press", targetMuscle: "Upper Chest", equipment: "Dumbbells, Incline Bench", sets: 3, reps: 10, restSeconds: 60, notes: "30 degree bench angle" },
          { name: "Cable Chest Fly", targetMuscle: "Chest", equipment: "Cable Machine", sets: 3, reps: 12, restSeconds: 60, notes: "Squeeze at peak contraction" },
          { name: "Tricep Rope Pushdown", targetMuscle: "Triceps", equipment: "Cable Machine", sets: 4, reps: 12, restSeconds: 60, notes: "Lock out elbows cleanly" },
        ],
      },
      {
        day: "Tuesday",
        focus: "Pull (Back & Biceps)",
        exercises: [
          { name: "Lat Pulldown", targetMuscle: "Lats", equipment: "Cable Machine", sets: 4, reps: 10, restSeconds: 75, notes: "Pull with elbows" },
          { name: "Chest-Supported Dumbbell Row", targetMuscle: "Upper Back", equipment: "Dumbbells, Incline Bench", sets: 3, reps: 10, restSeconds: 60, notes: "Zero spinal compression" },
          { name: "Seated Cable Row", targetMuscle: "Mid Back", equipment: "Cable Machine", sets: 3, reps: 12, restSeconds: 60, notes: "Neutral spine" },
          { name: "Dumbbell Bicep Curl", targetMuscle: "Biceps", equipment: "Dumbbells", sets: 3, reps: 12, restSeconds: 60, notes: "Controlled tempo" },
        ],
      },
      {
        day: "Wednesday",
        focus: "Legs & Core (Lumbar Protected)",
        exercises: [
          { name: "Leg Press", targetMuscle: "Quadriceps", equipment: "Leg Press Machine", sets: 4, reps: 10, restSeconds: 90, notes: "Zero lumbar flexion" },
          { name: "Lying Leg Curl", targetMuscle: "Hamstrings", equipment: "Leg Curl Machine", sets: 3, reps: 12, restSeconds: 60, notes: "Full range of motion" },
          { name: "Standing Calf Raise", targetMuscle: "Calves", equipment: "Calf Raise Machine", sets: 4, reps: 15, restSeconds: 45, notes: "Pause at bottom stretch" },
          { name: "Plank Hold", targetMuscle: "Core", equipment: "No equipment", sets: 3, reps: 12, restSeconds: 45, notes: "Keep core tight" },
        ],
      },
      {
        day: "Thursday",
        focus: "Shoulders & Arms",
        exercises: [
          { name: "Dumbbell Lateral Raise", targetMuscle: "Side Delts", equipment: "Dumbbells", sets: 4, reps: 12, restSeconds: 45, notes: "Lead with elbows" },
          { name: "Cable Face Pulls", targetMuscle: "Rear Delts", equipment: "Cable Machine", sets: 3, reps: 15, restSeconds: 60, notes: "External rotator focus" },
          { name: "Neutral-Grip Dumbbell Press", targetMuscle: "Shoulders", equipment: "Dumbbells", sets: 3, reps: 10, restSeconds: 60, notes: "Safe shoulder track" },
          { name: "Dumbbell Bicep Curl", targetMuscle: "Biceps", equipment: "Dumbbells", sets: 3, reps: 12, restSeconds: 60, notes: "Controlled tempo" },
        ],
      },
      {
        day: "Friday",
        focus: "Functional Conditioning",
        exercises: [
          { name: "Goblet Squat", targetMuscle: "Full Body", equipment: "Kettlebell, Dumbbells", sets: 3, reps: 12, restSeconds: 60, notes: "Keep chest proud" },
          { name: "Push Ups", targetMuscle: "Chest & Core", equipment: "No equipment", sets: 3, reps: 12, restSeconds: 60, notes: "Strict form" },
          { name: "Seated Cable Row", targetMuscle: "Back", equipment: "Cable Machine", sets: 3, reps: 12, restSeconds: 60, notes: "Moderate weight" },
        ],
      },
      {
        day: "Saturday",
        focus: "Active Recovery & Mobility",
        exercises: [
          { name: "Zone 2 Low-Intensity Walk", targetMuscle: "Cardio", equipment: "Treadmill", sets: 1, reps: 30, restSeconds: 0, notes: "30 minutes brisk recovery" },
          { name: "Plank Hold", targetMuscle: "Core", equipment: "No equipment", sets: 3, reps: 30, restSeconds: 45, notes: "Engage core" },
        ],
      },
    ],
    reviewedSchedule: [
      {
        day: "Monday",
        focus: "Push (Chest & Triceps)",
        exercises: [
          { name: "Flat Dumbbell Bench Press", targetMuscle: "Chest", equipment: "Dumbbells, Flat Bench", sets: 4, reps: 10, restSeconds: 75, notes: "Controlled descent" },
          { name: "Incline Dumbbell Press", targetMuscle: "Upper Chest", equipment: "Dumbbells, Incline Bench", sets: 3, reps: 10, restSeconds: 60, notes: "30 degree bench angle" },
          { name: "Cable Chest Fly", targetMuscle: "Chest", equipment: "Cable Machine", sets: 3, reps: 12, restSeconds: 60, notes: "Squeeze at peak contraction" },
          { name: "Tricep Rope Pushdown", targetMuscle: "Triceps", equipment: "Cable Machine", sets: 4, reps: 12, restSeconds: 60, notes: "Lock out elbows cleanly" },
        ],
      },
      {
        day: "Tuesday",
        focus: "Pull (Back & Biceps)",
        exercises: [
          { name: "Lat Pulldown", targetMuscle: "Lats", equipment: "Cable Machine", sets: 4, reps: 10, restSeconds: 75, notes: "Pull with elbows" },
          { name: "Chest-Supported Dumbbell Row", targetMuscle: "Upper Back", equipment: "Dumbbells, Incline Bench", sets: 3, reps: 10, restSeconds: 60, notes: "Zero spinal compression" },
          { name: "Seated Cable Row", targetMuscle: "Mid Back", equipment: "Cable Machine", sets: 3, reps: 12, restSeconds: 60, notes: "Neutral spine" },
          { name: "Dumbbell Bicep Curl", targetMuscle: "Biceps", equipment: "Dumbbells", sets: 3, reps: 12, restSeconds: 60, notes: "Controlled tempo" },
        ],
      },
      {
        day: "Wednesday",
        focus: "Legs & Core (Lumbar Protected)",
        exercises: [
          { name: "Leg Press", targetMuscle: "Quadriceps", equipment: "Leg Press Machine", sets: 4, reps: 10, restSeconds: 90, notes: "Zero lumbar flexion" },
          { name: "Lying Leg Curl", targetMuscle: "Hamstrings", equipment: "Leg Curl Machine", sets: 3, reps: 12, restSeconds: 60, notes: "Full range of motion" },
          { name: "Standing Calf Raise", targetMuscle: "Calves", equipment: "Calf Raise Machine", sets: 4, reps: 15, restSeconds: 45, notes: "Pause at bottom stretch" },
          { name: "Plank Hold", targetMuscle: "Core", equipment: "No equipment", sets: 3, reps: 12, restSeconds: 45, notes: "Keep lower back flat" },
        ],
      },
      {
        day: "Thursday",
        focus: "Shoulders & Arms",
        exercises: [
          { name: "Dumbbell Lateral Raise", targetMuscle: "Side Delts", equipment: "Dumbbells", sets: 4, reps: 12, restSeconds: 45, notes: "Lead with elbows" },
          { name: "Cable Face Pulls", targetMuscle: "Rear Delts", equipment: "Cable Machine", sets: 3, reps: 15, restSeconds: 60, notes: "External rotator focus" },
          { name: "Neutral-Grip Dumbbell Press", targetMuscle: "Shoulders", equipment: "Dumbbells", sets: 3, reps: 10, restSeconds: 60, notes: "Safe shoulder track" },
          { name: "Dumbbell Bicep Curl", targetMuscle: "Biceps", equipment: "Dumbbells", sets: 3, reps: 12, restSeconds: 60, notes: "Neutral wrist grip" },
        ],
      },
      {
        day: "Friday",
        focus: "Functional Conditioning",
        exercises: [
          { name: "Goblet Squat", targetMuscle: "Full Body", equipment: "Kettlebell, Dumbbells", sets: 3, reps: 12, restSeconds: 60, notes: "Keep chest proud" },
          { name: "Push Ups", targetMuscle: "Chest & Core", equipment: "No equipment", sets: 3, reps: 12, restSeconds: 60, notes: "Strict form" },
          { name: "Seated Cable Row", targetMuscle: "Back", equipment: "Cable Machine", sets: 3, reps: 12, restSeconds: 60, notes: "Moderate weight" },
        ],
      },
      {
        day: "Saturday",
        focus: "Active Recovery & Mobility",
        exercises: [
          { name: "Zone 2 Low-Intensity Walk", targetMuscle: "Cardio", equipment: "Treadmill", sets: 1, reps: 30, restSeconds: 0, notes: "30 minutes brisk recovery" },
          { name: "Plank Hold", targetMuscle: "Core", equipment: "No equipment", sets: 3, reps: 30, restSeconds: 45, notes: "Engage core" },
        ],
      },
    ],
    trainerNotes: "Great progress, Arjun! Please maintain a neutral spine on rows and don't skip the mobility work on Saturday.",
    reviewedAt: new Date(),
  });

  console.log("\n=======================================================");
  console.log("🎉 DATABASE RESET AND SEEDED SUCCESSFULLY!");
  console.log("=======================================================");
  console.log("1. OWNER ACCOUNT:");
  console.log("   User ID:  owner");
  console.log("   Password: Owner@123\n");

  console.log("2. TRAINER ACCOUNT (Strength & Conditioning):");
  console.log("   User ID:  9876543210");
  console.log("   Password: Trainer@123");
  console.log("   Name:     Vikram Rathore\n");

  console.log("3. DIETITIAN ACCOUNT (Sports & Athletic Nutrition):");
  console.log("   User ID:  9876543220");
  console.log("   Password: Dietitian@123");
  console.log("   Name:     Pooja Iyer\n");

  console.log("4. MEMBER ACCOUNT (Assigned to Vikram & Pooja):");
  console.log("   User ID:  9876543230");
  console.log("   Password: Member@123");
  console.log("   Name:     Arjun Verma");
  console.log("   Injury:   Lower Back Pain");
  console.log("   Routine:  Approved Mon-Sat Routine Active");
  console.log("=======================================================");

  await mongoose.disconnect();
}

resetAndSeed().catch(console.error);
