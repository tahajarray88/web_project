const express = require("express"); // Import Express
const router = express.Router(); // Create a new router

// Import the functions from the doctor controller
const {
  listProfessionals, // Get the list of all professionals
  getProfessional, // Get information about one professional
  getAvailability, // Get the available dates and times of a professional
} = require("../controllers/doctorController");

// Get all professionals
router.get("/", listProfessionals);

// Get one professional using their ID
router.get("/:id", getProfessional);

// Get the available dates and times of a professional using their ID
router.get("/:id/availability", getAvailability);

// Export the router so it can be used in other files
module.exports = router;
