require("dotenv").config();

const connectDB = require("../config/db");
const User = require("../models/User");

const createAdmin = async () => {
  try {
    await connectDB();

    const email = process.env.ADMIN_EMAIL?.toLowerCase().trim();
    const password = process.env.ADMIN_PASSWORD;
    const name = process.env.ADMIN_NAME || "NovaCare Administrator";

    if (!email || !password) {
      throw new Error("ADMIN_EMAIL and ADMIN_PASSWORD must be provided.");
    }

    const existingAdmin = await User.findOne({ email });

    if (existingAdmin) {
      console.log("An account with this email already exists.");
      process.exit(0);
    }

    const admin = await User.create({
      name,
      email,
      password,
      role: "admin",
      dateOfBirth: new Date("1990-01-01"),
      gender: "prefer_not_to_say",
      country: "Tunisia",
      city: "Tunis",
    });

    console.log("Admin account created successfully!");
    console.log("Admin email:", admin.email);

    process.exit(0);
  } catch (error) {
    console.error("Admin creation failed:", error.message);
    process.exit(1);
  }
};

createAdmin();
