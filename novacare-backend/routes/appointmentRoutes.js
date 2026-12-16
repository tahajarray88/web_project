const express = require("express"); // Import Express
const router = express.Router(); // Create a new router

// Import the middleware to check if the user is logged in
const protect = require("../middleware/authMiddleware");

// Import the functions from the appointment controller
const {
  bookAppointment, // Book a new appointment
  myAppointments, // Get the logged-in user's appointments
  cancelAppointment, // Cancel an appointment
  deleteAppointment, // Delete an appointment
  rescheduleAppointment, // Change the appointment date or time
  updateStatus, // Update the appointment status
} = require("../controllers/appointmentController");

// All routes below require the user to be logged in
router.use(protect);

// Create a new appointment
router.post("/", bookAppointment);

// Get all appointments of the logged-in user
router.get("/mine", myAppointments);

// Cancel an appointment using its ID
router.patch("/:id/cancel", cancelAppointment);

// Change the date or time of an appointment
router.patch("/:id/reschedule", rescheduleAppointment);

// Update the status of an appointment
router.patch("/:id/status", updateStatus);

// Delete an appointment using its ID
router.delete("/:id", deleteAppointment);

// Export the router so it can be used in other files
module.exports = router;
