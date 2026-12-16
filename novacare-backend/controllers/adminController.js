const User = require("../models/User"); // Import the User model to work with users in the database

// ==========================================
// PROFESSIONAL APPLICATIONS
// ==========================================

// GET /api/admin/applications/pending
exports.pendingApplications = async (req, res) => {
  try {
    // Find all doctors and nurses whose applications are still pending
    const applications = await User.find({
      role: { $in: ["doctor", "nurse"] },
      status: "pending",
    })
      .select("-password") // Do not include passwords
      .sort({ createdAt: -1 }); // Show the newest applications first

    // Prepare the application data to send to the admin
    const shaped = applications.map((u) => ({
      _id: u._id, // User ID
      user: {
        name: u.name, // User's name
        email: u.email, // User's email
        city: u.city, // User's city
        country: u.country, // User's country
      },
      professionalRole: u.role, // Doctor or nurse
      specialty: u.specialty, // Professional specialty
      qualification: u.qualification, // Professional qualification
      licenseNumber: u.licenseNumber, // Professional license number
      yearsExperience: u.yearsExperience, // Years of experience
    }));

    // Send the list of applications as a response
    return res.json({ applications: shaped });
  } catch (error) {
    // Show the error in the console if something goes wrong
    console.error("Pending applications error:", error);

    // Send an error message to the client
    return res.status(500).json({
      message: "Unable to load applications.",
    });
  }
};

// PATCH /api/admin/applications/:id/approve
exports.approveApplication = async (req, res) => {
  try {
    // Find the user using the ID from the URL
    const user = await User.findById(req.params.id);

    // Check if the user exists
    if (!user) {
      return res.status(404).json({
        message: "Application not found.",
      });
    }

    // Only doctors and nurses can have their applications approved
    if (!["doctor", "nurse"].includes(user.role)) {
      return res.status(400).json({
        message: "Only doctor and nurse applications can be approved.",
      });
    }

    // Check if the application is still waiting for approval
    if (user.status !== "pending") {
      return res.status(400).json({
        message: "This application is no longer pending.",
      });
    }

    // Change the application status to active
    user.status = "active";
    await user.save(); // Save the changes in the database

    // Send a success message
    return res.json({
      message: "Professional application approved successfully.",
    });
  } catch (error) {
    // Show the error in the console
    console.error("Approve application error:", error);

    // Send an error message
    return res.status(500).json({
      message: "Unable to approve application.",
    });
  }
};

// PATCH /api/admin/applications/:id/reject
exports.rejectApplication = async (req, res) => {
  try {
    // Find the user using the ID from the URL
    const user = await User.findById(req.params.id);

    // Check if the user exists
    if (!user) {
      return res.status(404).json({
        message: "Application not found.",
      });
    }

    // Only doctors and nurses can have their applications rejected
    if (!["doctor", "nurse"].includes(user.role)) {
      return res.status(400).json({
        message: "Only doctor and nurse applications can be rejected.",
      });
    }

    // Check if the application is still waiting for approval
    if (user.status !== "pending") {
      return res.status(400).json({
        message: "This application is no longer pending.",
      });
    }

    // Change the application status to rejected
    user.status = "rejected";
    await user.save(); // Save the changes in the database

    // Send a success message
    return res.json({
      message: "Professional application rejected successfully.",
    });
  } catch (error) {
    // Show the error in the console
    console.error("Reject application error:", error);

    // Send an error message
    return res.status(500).json({
      message: "Unable to reject application.",
    });
  }
};

// ==========================================
// USER MANAGEMENT
// ==========================================

// GET /api/admin/users
exports.getAllUsers = async (req, res) => {
  try {
    // Find all users, hide their passwords, and show newest users first
    const users = await User.find().select("-password").sort({ createdAt: -1 });

    // Send the list of users
    return res.json({ users });
  } catch (error) {
    // Show the error in the console
    console.error("Get users error:", error);

    // Send an error message
    return res.status(500).json({
      message: "Unable to load users.",
    });
  }
};

// DELETE /api/admin/users/:id
exports.deleteUser = async (req, res) => {
  try {
    // Find the user using the ID from the URL
    const user = await User.findById(req.params.id);

    // Check if the user exists
    if (!user) {
      return res.status(404).json({
        message: "User not found.",
      });
    }

    // Prevent the admin from deleting their own account
    if (user._id.toString() === req.user.id) {
      return res.status(400).json({
        message: "You cannot delete your own account.",
      });
    }

    // Prevent deleting admin accounts
    if (user.role === "admin") {
      return res.status(403).json({
        message: "Administrator accounts cannot be deleted here.",
      });
    }

    // Delete the user from the database
    await user.deleteOne();

    // Send a success message
    return res.json({
      message: "User deleted successfully.",
    });
  } catch (error) {
    // Show the error in the console
    console.error("Delete user error:", error);

    // Send an error message
    return res.status(500).json({
      message: "Unable to delete user.",
    });
  }
};

// PATCH /api/admin/users/:id/role
exports.updateUserRole = async (req, res) => {
  try {
    // Get the new role from the request body
    const { role } = req.body;

    // List of roles that the admin is allowed to assign
    const allowedRoles = ["patient", "doctor", "nurse", "receptionist"];

    // Check if the new role is allowed
    if (!allowedRoles.includes(role)) {
      return res.status(400).json({
        message: "Invalid role.",
      });
    }

    // Find the user using the ID from the URL
    const user = await User.findById(req.params.id);

    // Check if the user exists
    if (!user) {
      return res.status(404).json({
        message: "User not found.",
      });
    }

    // Prevent changing the role of an admin
    if (user.role === "admin") {
      return res.status(403).json({
        message: "Administrator roles cannot be changed here.",
      });
    }

    // Update the user's role
    user.role = role;

    // Doctors and nurses must wait for approval
    // Other roles become active immediately
    if (role === "doctor" || role === "nurse") {
      user.status = "pending";
    } else {
      user.status = "active";
    }

    await user.save(); // Save the changes in the database

    // Send a success message with the updated user information
    return res.json({
      message: "User role updated successfully.",
      user: {
        id: user._id,
        role: user.role,
        status: user.status,
      },
    });
  } catch (error) {
    // Show the error in the console
    console.error("Update role error:", error);

    // Send an error message
    return res.status(500).json({
      message: "Unable to update user role.",
    });
  }
};