const express = require("express"); // Import Express
const router = express.Router(); // Create a new router

// Import the middleware to check if the user is logged in
const protect = require("../middleware/authMiddleware");
const requireRole = require("../middleware/roleMiddleware");

// Import the functions from the nurse request controller
const {
  listNurses, // Get the list of nurses
  getNurseAvailability, // Get the available dates and times of a nurse
  createRequest, // Create a new request to book a nurse
  myRequests, // Get the requests of the logged-in user
  updateStatus, // Update the status of a request
} = require("../controllers/nurseRequestController");

// All routes below require the user to be logged in
router.use(protect);

// Doctors can see the list of nurses
router.get("/nurses", requireRole("doctor"), listNurses);

// Doctors can see the availability of a nurse using their ID
router.get(
  "/nurses/:id/availability",
  requireRole("doctor"),
  getNurseAvailability,
);

// Only doctors can send a request to book a nurse
router.post("/", requireRole("doctor"), createRequest);

// Doctors, nurses, and admins can see their requests
router.get("/mine", requireRole("doctor", "nurse", "admin"), myRequests);

// Nurses can accept, decline, or complete requests
// Doctors can cancel their requests
router.patch("/:id/status", requireRole("doctor", "nurse"), updateStatus);

// Export the router so it can be used in other files
module.exports = router;
