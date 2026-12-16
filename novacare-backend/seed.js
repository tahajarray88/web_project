const mongoose = require("mongoose");
require("dotenv").config();

const User = require("./models/User");

const seedDatabase = async () => {
  try {
    // 1. Check MongoDB configuration
    if (!process.env.MONGO_URI) {
      throw new Error("MONGO_URI is missing from your .env file.");
    }

    // 2. Connect using the backend environment configuration
    await mongoose.connect(process.env.MONGO_URI);

    console.log("MongoDB connected for database seeding.");

    // 3. Remove only our existing demo accounts
    await User.deleteMany({
      email: {
        $in: ["admin@novacare.com", "doctor@novacare.com"],
      },
    });

    // 4. Create the administrator
    // User.js automatically hashes the password.
    await User.create({
      name: "Admin",
      email: "admin@novacare.com",
      password: "password123",
      role: "admin",
      status: "active",
    });

    // 5. Create an approved demo doctor
    await User.create({
      name: "Dr. Sarah Jenkins",
      email: "doctor@novacare.com",
      password: "password123",
      role: "doctor",
      status: "active",
      specialty: "Cardiology",
      licenseNumber: "LIC-123",
      city: "Tunis",
      country: "Tunisia",
    });

    console.log("--------------------------------");
    console.log("NovaCare database seeded!");
    console.log("--------------------------------");
    console.log("Admin: admin@novacare.com");
    console.log("Doctor: doctor@novacare.com");
    console.log("Password: password123");
    console.log("--------------------------------");
  } catch (error) {
    console.error("Database seeding failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

seedDatabase();
