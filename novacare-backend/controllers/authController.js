const jwt = require("jsonwebtoken"); // Import JWT to create login tokens
const User = require("../models/User"); // Import the User model

// ==========================================
// JWT
// ==========================================

// Create a token for the user
const signToken = (user) => {
  // Check if the JWT secret key exists
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is not configured.");
  }

  // Create a token containing the user's ID and role
  return jwt.sign(
    {
      id: user._id.toString(), // User ID
      role: user.role, // User role
    },
    process.env.JWT_SECRET, // Secret key used to create the token
    { expiresIn: "7d" }, // Token expires after 7 days
  );
};

// ==========================================
// REMOVE PASSWORD FROM USER DATA
// ==========================================

// Remove the password before sending user information
const sanitize = (user) => {
  const obj = user.toObject(); // Convert the user into a normal JavaScript object
  delete obj.password; // Remove the password from the object
  return obj; // Return the user information without the password
};

// ==========================================
// REGISTER
// ==========================================

// Function to create a new account
exports.register = async (req, res) => {
  try {
    // Get the user's information from the request body
    const {
      name,
      email,
      password,
      role = "patient", // If no role is given, the account will be a patient
      dateOfBirth,
      gender,
      country,
      city,
      phone,
      specialty,
      qualification,
      licenseNumber,
      yearsExperience,
      clinic,
    } = req.body;

    // 1. Validate required fields
    // Make sure name, email and password are provided
    if (
      typeof name !== "string" ||
      !name.trim() ||
      typeof email !== "string" ||
      !email.trim() ||
      typeof password !== "string" ||
      !password
    ) {
      return res.status(400).json({
        message: "Name, email and password are required.",
      });
    }

    // Check if the password has at least 8 characters
    if (password.length < 8) {
      return res.status(400).json({
        message: "Password must contain at least 8 characters.",
      });
    }

    // 2. Validate email
    // Remove extra spaces and convert the email to lowercase
    const normalizedEmail = email.trim().toLowerCase();

    // Check if the email has a valid format
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(normalizedEmail)) {
      return res.status(400).json({
        message: "Please provide a valid email address.",
      });
    }

    // 3. Only patients, doctors and nurses can register
    // Other account types cannot register through this route
    if (!["patient", "doctor", "nurse"].includes(role)) {
      return res.status(403).json({
        message: "This account type cannot register publicly.",
      });
    }

    // 4. Validate date of birth
    // Check if the date is valid and not in the future
    if (dateOfBirth) {
      const dob = new Date(dateOfBirth);

      if (Number.isNaN(dob.getTime()) || dob > new Date()) {
        return res.status(400).json({
          message: "Please provide a valid date of birth.",
        });
      }
    }

    // 5. Validate professional information
    // Doctors must provide their medical specialty
    if (role === "doctor" && !specialty?.trim()) {
      return res.status(400).json({
        message: "Medical specialty is required.",
      });
    }

    // Nurses must provide their qualification
    if (role === "nurse" && !qualification?.trim()) {
      return res.status(400).json({
        message: "Nursing qualification is required.",
      });
    }

    // Doctors and nurses must provide their license number
    if (
      role !== "patient" &&
      (typeof licenseNumber !== "string" || !licenseNumber.trim())
    ) {
      return res.status(400).json({
        message: "Professional license number is required.",
      });
    }

    // 6. Validate experience
    // Convert years of experience into a number
    const experience = Number(yearsExperience ?? 0);

    // Experience must be a valid whole number between 0 and 70
    if (
      !Number.isFinite(experience) ||
      !Number.isInteger(experience) ||
      experience < 0 ||
      experience > 70
    ) {
      return res.status(400).json({
        message: "Invalid years of experience.",
      });
    }

    // 7. Check duplicate email
    // Search for an account with the same email
    const existingUser = await User.findOne({
      email: normalizedEmail,
    });

    // Stop if the email is already used
    if (existingUser) {
      return res.status(409).json({
        message: "Email already registered.",
      });
    }

    // 8. Check duplicate professional license
    // Doctors and nurses must have a unique license number
    if (role !== "patient") {
      const normalizedLicense = licenseNumber.trim();

      // Search for another user with the same license number
      const existingLicense = await User.findOne({
        licenseNumber: normalizedLicense,
      });

      // Stop if the license number is already used
      if (existingLicense) {
        return res.status(409).json({
          message: "Professional license number already registered.",
        });
      }
    }

    // 9. Determine account status
    // Patients become active immediately
    // Doctors and nurses must wait for admin approval
    const status = role === "patient" ? "active" : "pending";

    // 10. Create account
    // Password hashing is handled by the User model.
    // Save the new user's information in the database
    const user = await User.create({
      name: name.trim(), // Save the name without extra spaces
      email: normalizedEmail, // Save the cleaned email
      password, // Save the password
      role, // Save the user's role
      status, // Save the account status
      dateOfBirth: dateOfBirth || undefined, // Save date of birth if provided
      gender,
      country,
      city,
      phone,
      specialty: role === "doctor" ? specialty.trim() : "", // Save specialty only for doctors
      qualification: role === "nurse" ? qualification.trim() : "", // Save qualification only for nurses
      licenseNumber: role !== "patient" ? licenseNumber.trim() : "", // Save license only for professionals
      yearsExperience: role !== "patient" ? experience : 0, // Save experience for professionals
      clinic,
    });

    // 11. Professionals must wait for approval
    // Send a message if the new account is a doctor or nurse
    if (status === "pending") {
      return res.status(202).json({
        message:
          "Your application has been submitted successfully. Please wait for admin approval before logging in.",
        user: sanitize(user), // Send user information without the password
        requiresApproval: true, // Show that admin approval is needed
      });
    }

    // 12. Patients can access their account immediately
    // Create a login token for the new patient
    const token = signToken(user);

    // Send a success response with the token and user information
    return res.status(201).json({
      message: "Account created successfully.",
      token,
      user: sanitize(user),
      requiresApproval: false,
    });
  } catch (error) {
    // Show the error in the console
    console.error("Registration error:", error);

    // Handle duplicate email or license number errors
    if (error.code === 11000) {
      return res.status(409).json({
        message: "Email or professional license already registered.",
      });
    }

    // Handle errors caused by invalid user information
    if (error.name === "ValidationError") {
      return res.status(400).json({
        message: error.message,
      });
    }

    // Send a general error message
    return res.status(500).json({
      message: "Registration failed. Please try again.",
    });
  }
};

// ==========================================
// LOGIN
// ==========================================

// Function to log in an existing user
exports.login = async (req, res) => {
  try {
    // Get the email and password from the request
    const { email, password } = req.body;

    // Check if email and password were provided
    if (
      typeof email !== "string" ||
      !email.trim() ||
      typeof password !== "string" ||
      !password
    ) {
      return res.status(400).json({
        message: "Email and password are required.",
      });
    }

    // Find the user using their email
    const user = await User.findOne({
      email: email.trim().toLowerCase(),
    });

    // Check if the user exists
    if (!user) {
      return res.status(401).json({
        message: "Invalid email or password.",
      });
    }

    // Verify password
    // Compare the entered password with the saved password
    const passwordMatches = await user.comparePassword(password);

    // Stop if the password is incorrect
    if (!passwordMatches) {
      return res.status(401).json({
        message: "Invalid email or password.",
      });
    }

    // Check account approval
    // Check if the professional application is still waiting for approval
    if (user.status === "pending") {
      return res.status(403).json({
        message: "Your application is awaiting admin approval.",
        status: "pending",
      });
    }

    // Check if the application was rejected
    if (user.status === "rejected") {
      return res.status(403).json({
        message:
          "Your application has been rejected. Please contact the administrator.",
        status: "rejected",
      });
    }

    // Make sure the account is active
    if (user.status !== "active") {
      return res.status(403).json({
        message: "Your account is not active.",
      });
    }

    // Generate token only for active accounts
    // Create a login token for the user
    const token = signToken(user);

    // Send a successful login response
    return res.status(200).json({
      message: "Login successful.",
      token,
      user: sanitize(user), // Send user information without the password
    });
  } catch (error) {
    // Show the error in the console
    console.error("Login error:", error);

    // Send an error message
    return res.status(500).json({
      message: "Login failed. Please try again.",
    });
  }
};

// ==========================================
// GET CURRENT USER
// ==========================================

// Function to get information about the logged-in user
exports.getMe = async (req, res) => {
  try {
    // Find the user using the ID stored in the token
    // Do not include the password
    const user = await User.findById(req.user.id).select("-password");

    // Check if the user exists
    if (!user) {
      return res.status(401).json({
        message: "User not found.",
      });
    }

    // Check if the account is active
    if (user.status !== "active") {
      return res.status(403).json({
        message: "Your account is not active.",
      });
    }

    // Send the current user's information
    return res.status(200).json({
      user: sanitize(user),
    });
  } catch (error) {
    // Show the error in the console
    console.error("getMe error:", error);

    // Send an error message if the session cannot be checked
    return res.status(500).json({
      message: "Unable to verify session.",
    });
  }
};
