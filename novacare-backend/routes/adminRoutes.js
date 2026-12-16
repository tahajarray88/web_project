const express = require("express"); // Import Express
const router = express.Router(); // Create a new router

// Import the middleware used to protect routes
const protect = require("../middleware/authMiddleware");
const requireRole = require("../middleware/roleMiddleware");

// Import the functions from the admin controller
const {
  pendingApplications, // Get applications waiting for approval
  approveApplication, // Approve an application
  rejectApplication, // Reject an application
  getAllUsers, // Get all users
  deleteUser, // Delete a user
  updateUserRole, // Change a user's role
} = require("../controllers/adminController");

// All routes below require the user to be logged in and have the admin role
router.use(protect, requireRole("admin"));

// PROFESSIONAL APPLICATIONS

// Get all applications that are waiting for approval
router.get("/applications/pending", pendingApplications);

// Approve an application using its ID
router.patch("/applications/:id/approve", approveApplication);

// Reject an application using its ID
router.patch("/applications/:id/reject", rejectApplication);

// USER MANAGEMENT

// Get the list of all users
router.get("/users", getAllUsers);

// Delete a user using their ID
router.delete("/users/:id", deleteUser);

// Change a user's role using their ID
router.patch("/users/:id/role", updateUserRole);

// Export the router so it can be used in other files
module.exports = router;