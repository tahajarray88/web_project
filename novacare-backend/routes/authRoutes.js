const express = require("express"); // Import Express
const router = express.Router(); // Create a new router

// Import the middleware to protect routes
const protect = require("../middleware/authMiddleware");

// Import the functions from the authentication controller
const {
  register, // Create a new user account
  login, // Log in to an existing account
  getMe, // Get information about the logged-in user
} = require("../controllers/authController");

// Route to register a new user
router.post("/register", register);

// Route to log in a user
router.post("/login", login);

// Route to get the logged-in user's information
// The protect middleware checks if the user is authenticated
router.get("/me", protect, getMe);

// Export the router so it can be used in other files
module.exports = router;
