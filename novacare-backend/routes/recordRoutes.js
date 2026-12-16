const express = require("express"); // Import Express
const router = express.Router(); // Create a new router

// Import the middleware to check if the user is logged in
const protect = require("../middleware/authMiddleware");
const requireRole = require("../middleware/roleMiddleware");

// Import the functions from the record controller
const {
  createRecord, // Create a new medical record
  myRecords, // Get the patient's medical records
  writtenRecords, // Get the records written by a doctor
} = require("../controllers/recordController");

// All routes below require the user to be logged in
router.use(protect);

// Only doctors can create a medical record
router.post("/", requireRole("doctor"), createRecord);

// Only patients can see their own medical records
router.get("/mine", requireRole("patient"), myRecords);

// Doctors can see the medical records they have written
router.get("/written", requireRole("doctor"), writtenRecords);

// Export the router so it can be used in other files
module.exports = router;
