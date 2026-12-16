const express = require("express"); // Import Express
const router = express.Router(); // Create a new router

// Import the middleware to check if the user is logged in
const protect = require("../middleware/authMiddleware");
const requireRole = require("../middleware/roleMiddleware");

// Import the functions from the reception controller
const {
  getDailyAppointments, // Get today's appointments
  checkInPatient, // Check in a patient
} = require("../controllers/receptionController");

// Only logged-in admins and receptionists can access these routes
router.use(protect, requireRole("admin", "receptionist"));

// Get all appointments for today
router.get("/daily", getDailyAppointments);

// Check in a patient using their appointment ID
router.patch("/:id/checkin", checkInPatient);

// Export the router so it can be used in other files
module.exports = router;
