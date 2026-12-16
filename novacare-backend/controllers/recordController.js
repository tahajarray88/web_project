const mongoose = require("mongoose");
const Record = require("../models/Record");
const Appointment = require("../models/Appointment");

// ================= CREATE RECORD (doctor / nurse) =================

// Create a medical record for an appointment
exports.createRecord = async (req, res) => {
  try {
    // Get the appointment ID and medical information from the request
    const { appointmentId, diagnosis, prescription, notes } = req.body;

    // Check that the required information is provided
    if (!appointmentId || !diagnosis || !prescription) {
      return res.status(400).json({
        message: "Appointment, diagnosis and prescription are required.",
      });
    }

    // Check if the appointment ID has a valid format
    if (!mongoose.isValidObjectId(appointmentId)) {
      return res.status(400).json({
        message: "Invalid appointment ID.",
      });
    }

    // Find the appointment in the database
    const appointment = await Appointment.findById(appointmentId);

    // Check if the appointment exists
    if (!appointment) {
      return res.status(404).json({
        message: "Appointment not found.",
      });
    }

    // A professional can only write records for their own appointments
    if (appointment.professional.toString() !== req.user.id) {
      return res.status(403).json({ message: "Not allowed." });
    }

    // The appointment must have been accepted first
    if (!["confirmed", "completed"].includes(appointment.status)) {
      return res.status(400).json({
        message: "You can only write a record for an accepted appointment.",
      });
    }

    // Create the medical record using the appointment information
    const record = await Record.create({
      patient: appointment.patient, // Get the patient from the appointment
      doctor: req.user.id, // Save the ID of the logged-in professional
      appointment: appointment._id, // Link the record to the appointment
      diagnosis: String(diagnosis).trim(), // Remove extra spaces from diagnosis
      prescription: String(prescription).trim(), // Remove extra spaces from prescription
      notes: typeof notes === "string" ? notes.trim() : "", // Save notes if they are provided
    });

    // Send the created record back to the client
    return res.status(201).json({ record });
  } catch (err) {
    // Display the error in the server console
    console.error("Create record error:", err);

    // Send an error response if something goes wrong
    return res.status(500).json({
      message: "Unable to save the record.",
    });
  }
};

// ================= MY RECORDS (patient) =================

// Get all medical records of the logged-in patient
exports.myRecords = async (req, res) => {
  try {
    // Find records that belong to the current patient
    const records = await Record.find({ patient: req.user.id })
      // Get the doctor's name, role and specialty instead of only the ID
      .populate("doctor", "name role specialty")
      // Show the newest records first
      .sort({ createdAt: -1 });

    // Send the records back to the client
    return res.json({ records });
  } catch (err) {
    // Display the error in the server console
    console.error("Load my records error:", err);

    // Send an error response if something goes wrong
    return res.status(500).json({
      message: "Unable to load records.",
    });
  }
};

// ================= RECORDS I WROTE (doctor / nurse) =================

// Get all medical records written by the logged-in professional
exports.writtenRecords = async (req, res) => {
  try {
    // Find records created by the current professional
    const records = await Record.find({ doctor: req.user.id })
      // Get the patient's name and email instead of only the ID
      .populate("patient", "name email")
      // Show the newest records first
      .sort({ createdAt: -1 });

    // Send the records back to the client
    return res.json({ records });
  } catch (err) {
    // Display the error in the server console
    console.error("Load written records error:", err);

    // Send an error response if something goes wrong
    return res.status(500).json({
      message: "Unable to load records.",
    });
  }
};
