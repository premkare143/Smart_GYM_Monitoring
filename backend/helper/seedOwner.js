const User = require("../models/User");

// Creates the predefined Owner account once. No owner registration API exists.
module.exports = async function seedOwner() {
  const userId = process.env.OWNER_ID || "owner";
  if (await User.exists({ role: "owner" })) return;
  await User.create({
    userId,
    password: process.env.OWNER_PASSWORD || "Owner@123",
    role: "owner",
    name: process.env.OWNER_NAME || "Gym Owner",
  });
  console.log(`Owner account created (ID: ${userId})`);
};
