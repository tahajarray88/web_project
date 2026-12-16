require("dotenv").config();

const mongoose = require("mongoose");
const connectDB = require("../config/db");
const User = require("../models/User");

const resetAdminPassword = async () => {
  try {
    if (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD) {
      throw new Error("ADMIN_EMAIL and ADMIN_PASSWORD are required.");
    }

    await connectDB();

    const admin = await User.findOne({
      email: process.env.ADMIN_EMAIL.toLowerCase().trim(),
      role: "admin",
    }).select("+password");

    if (!admin) {
      throw new Error("Admin account not found.");
    }

    // Complete fields required by the User schema
    if (!admin.city) admin.city = "Tunis";
    if (!admin.country) admin.country = "Tunisia";
    if (!admin.dateOfBirth) admin.dateOfBirth = new Date("1990-01-01");

    admin.password = process.env.ADMIN_PASSWORD;

    await admin.save();

    console.log("Admin password reset successfully.");
  } catch (error) {
    console.error("Password reset failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

resetAdminPassword();
