const path = require("path");
require("dotenv").config({ path: path.join(__dirname, ".env") });
const express = require("express");
const cors = require("cors");
const connectDB = require("./database");
const seedOwner = require("./helper/seedOwner");
const { initGridFS } = require("./gridfs");
const { notFound, errorHandler } = require("./helper/errorHandler");

const app = express();
app.use(cors());
app.use(express.json());

app.get("/api/health", (_req, res) => res.json({ status: "ok" }));
app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/owner", require("./routes/ownerRoutes"));
app.use("/api/staff", require("./routes/staffRoutes"));
app.use("/api/trainer", require("./routes/trainerRoutes"));
app.use("/api/member", require("./routes/memberRoutes"));
app.use("/api/members", require("./routes/memberRoutes"));
app.use("/api/workout-plans", require("./routes/workoutPlanRoutes"));
app.use("/api/diet-plans", require("./routes/dietPlanRoutes"));
app.use("/api/assignments", require("./routes/assignmentRoutes"));
app.use("/api/documents", require("./routes/documentRoutes"));
app.use("/api/recommendations", require("./routes/recommendationRoutes"));
app.use("/api/memberships", require("./routes/membershipRoutes"));
app.use("/api/notifications", require("./routes/notificationRoutes"));
app.use("/api/adherence", require("./routes/adherenceRoutes"));
app.use("/api/progression", require("./routes/progressionRoutes"));
app.use("/api/handovers", require("./routes/handoverRoutes"));

app.use(notFound);
app.use(errorHandler);

module.exports = app;

if (require.main === module) {
  if (!process.env.JWT_SECRET) {
    console.error("JWT_SECRET missing in .env");
    process.exit(1);
  }
  connectDB()
    .then(() => {
      initGridFS(); // initialise GridFS bucket after mongoose connects
      return seedOwner();
    })
    .then(async () => {
      const { ensureDefaultPlans, syncAllMembershipStatuses } = require("./controllers/membershipController");
      await ensureDefaultPlans();
      await syncAllMembershipStatuses();
      setInterval(() => syncAllMembershipStatuses().catch(() => {}), 60 * 60 * 1000);
      app.listen(process.env.PORT || 5000, () =>
        console.log(`Server running on port ${process.env.PORT || 5000}`),
      );
    })
    .catch((e) => {
      console.error(e.message);
      process.exit(1);
    });
}
