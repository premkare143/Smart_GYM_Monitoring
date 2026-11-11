require("dotenv").config({ path: __dirname + "/.env" });
const connectDB = require("./database");
const User = require("./models/User");
const WorkoutSuggestion = require("./models/WorkoutSuggestion");
const WorkoutPlan = require("./models/WorkoutPlan");
const { reviewWorkoutSuggestion } = require("./controllers/recommendationController");

async function testReview() {
  await connectDB();
  const trainer = await User.findOne({ role: "trainer", name: "Vikram" });
  const member = await User.findOne({ role: "member", name: "Arjun" });

  let suggestion = await WorkoutSuggestion.findOne({ member: member._id });
  console.log("Current Suggestion:", suggestion._id, "Status:", suggestion.status);

  // If rejected or pending, approve it
  const mockRes = {
    statusCode: 200,
    status(c) { this.statusCode = c; return this; },
    json(d) {
      console.log("Response:", this.statusCode, d.message);
      console.log("Updated Suggestion Status:", d.suggestion.status);
    }
  };

  await reviewWorkoutSuggestion({
    user: trainer,
    params: { id: suggestion._id.toString() },
    body: {
      status: "approved",
      reviewedSchedule: suggestion.suggestedSchedule,
      trainerNotes: "Great job! Keep proper form on bench press.",
    }
  }, mockRes);

  const updatedPlan = await WorkoutPlan.findOne({ member: member._id, isActive: true });
  console.log("Active WorkoutPlan found for member:", !!updatedPlan, "Status:", updatedPlan ? updatedPlan.status : null);
  process.exit(0);
}

testReview().catch(err => { console.error(err); process.exit(1); });

