const mongoose = require("mongoose");
const Appointment = require("../models/Appointment");

// ==========================================
// GET TODAY'S DATE IN THE CLINIC TIME ZONE
// ==========================================

const getClinicDate = () => {
  // Get the clinic time zone from the environment settings
  // Use Africa/Tunis if no time zone is set
  const timeZone = process.env.CLINIC_TIME_ZONE || "Africa/Tunis";

  // Get today's date using the clinic's time zone
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  // Create an object to store the date parts
  const dateParts = {};

  // Save the year, month, and day
  for (const part of parts) {
    // Ignore separators and keep only the date values
    if (part.type !== "literal") {
      dateParts[part.type] = part.value;
    }
  }

  // Return the date in YYYY-MM-DD format
  return `${dateParts.year}-${dateParts.month}-${dateParts.day}`;
};

// ==========================================
// GET DAILY APPOINTMENTS
// GET /api/reception/daily
// ==========================================

exports.getDailyAppointments = async (req, res) => {
  try {
    // Get today's date in the clinic's time zone
    const today = getClinicDate();

    // Find today's pending and confirmed appointments
    const appointments = await Appointment.find({
      date: today,
      status: { $in: ["pending", "confirmed"] },
    })
      // Get the patient's name and phone number
      .populate("patient", "name phone")
      // Get the doctor's name and role
      .populate("professional", "name role")
      // Get the name of the person who checked in the patient
      .populate("checkedInBy", "name")
      // Sort appointments by start time, from earliest to latest
      .sort({ startTime: 1 });

    // Return today's date and the list of appointments
    return res.status(200).json({
      date: today,
      appointments,
    });
  } catch (error) {
    // Show the error in the server console
    console.error("Get daily appointments error:", error);

    // Send an error response
    return res.status(500).json({
      message: "Unable to load daily appointments.",
    });
  }
};

// ==========================================
// CHECK IN A PATIENT
// PATCH /api/reception/:id/checkin
// ==========================================

exports.checkInPatient = async (req, res) => {
  try {
    // Get the appointment ID from the URL
    const { id } = req.params;

    // Check if the appointment ID is valid
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        message: "Invalid appointment ID.",
      });
    }

    // Find the appointment in the database
    const appointment = await Appointment.findById(id);

    // If the appointment does not exist, return an error
    if (!appointment) {
      return res.status(404).json({
        message: "Appointment not found.",
      });
    }

    // Get today's date in the clinic's time zone
    const today = getClinicDate();

    // Only allow check-in for appointments scheduled for today
    if (appointment.date !== today) {
      return res.status(400).json({
        message: "Only appointments scheduled for today can be checked in.",
      });
    }

    // Only confirmed appointments can be checked in
    if (appointment.status !== "confirmed") {
      return res.status(400).json({
        message: "Only confirmed appointments can be checked in.",
      });
    }

    // Check if the patient has already been checked in
    if (appointment.checkedInAt) {
      return res.status(409).json({
        message: "This patient has already been checked in.",
      });
    }

    // Save the current date and time as the check-in time
    appointment.checkedInAt = new Date();

    // Save the ID of the logged-in reception user
    appointment.checkedInBy = req.user.id;

    // Save the changes to the database
    await appointment.save();

    // Find the updated appointment and get the related user information
    const updatedAppointment = await Appointment.findById(id)
      // Get the patient's name and phone number
      .populate("patient", "name phone")
      // Get the doctor's name and role
      .populate("professional", "name role")
      // Get the name of the person who checked in the patient
      .populate("checkedInBy", "name");

    // Return a success message and the updated appointment
    return res.status(200).json({
      message: "Patient checked in successfully.",
      appointment: updatedAppointment,
    });
  } catch (error) {
    // Show the error in the server console
    console.error("Patient check-in error:", error);

    // Send an error response
    return res.status(500).json({
      message: "Check-in failed.",
    });
  }
};
