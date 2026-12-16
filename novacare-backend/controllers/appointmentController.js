const mongoose = require("mongoose"); // Import Mongoose
const Appointment = require("../models/Appointment"); // Import the Appointment model
const User = require("../models/User"); // Import the User model

// Every appointment lasts 30 minutes.
const APPOINTMENT_DURATION = 30;

// This function adds minutes to a given time
const addMinutes = (time, minutes) => {
  const [h, m] = time.split(":").map(Number); // Get hours and minutes
  const total = h * 60 + m + minutes; // Convert time to minutes and add the new minutes

  const hh = String(Math.floor(total / 60)).padStart(2, "0"); // Calculate the new hours
  const mm = String(total % 60).padStart(2, "0"); // Calculate the remaining minutes

  return `${hh}:${mm}`; // Return the new time
};

// Check if the date and time are correct and in the future
const validateAppointmentDateTime = (date, startTime) => {
  // Check if the date and time have the correct format
  if (
    typeof date !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    typeof startTime !== "string" ||
    !/^([01]\d|2[0-3]):[0-5]\d$/.test(startTime)
  ) {
    return "Invalid date or time format."; // Return an error if the format is wrong
  }

  // Separate the date into year, month and day
  const [year, month, day] = date.split("-").map(Number);

  // Separate the time into hours and minutes
  const [hours, minutes] = startTime.split(":").map(Number);

  // Create a date object using the given date and time
  const appointmentDate = new Date(year, month - 1, day, hours, minutes);

  // Check if the calendar date really exists
  if (
    appointmentDate.getFullYear() !== year ||
    appointmentDate.getMonth() !== month - 1 ||
    appointmentDate.getDate() !== day
  ) {
    return "Invalid calendar date.";
  }

  // Make sure the appointment does not finish after midnight
  if (hours * 60 + minutes + APPOINTMENT_DURATION > 1440) {
    return "Appointments cannot extend past midnight.";
  }

  // Make sure the appointment is in the future
  if (appointmentDate <= new Date()) {
    return "Appointments must be scheduled in the future.";
  }

  return null; // No error was found
};

// Check if the professional already has another appointment at this time
const hasConflict = async (
  professionalId,
  date,
  startTime,
  endTime,
  excludeId = null,
) => {
  // Search for appointments with the same professional, date and overlapping time
  const filter = {
    professional: professionalId,
    date,
    status: { $in: ["pending", "confirmed"] }, // Only check pending and confirmed appointments
    startTime: { $lt: endTime }, // Check if the existing appointment starts before the new one ends
    endTime: { $gt: startTime }, // Check if the existing appointment ends after the new one starts
  };

  // If an appointment ID is given, ignore that appointment
  if (excludeId) {
    filter._id = { $ne: excludeId };
  }

  // Return the first appointment that matches the conditions
  return Appointment.findOne(filter);
};

// Check if the current user is allowed to manage this appointment
const canManageAppointment = (appointment, user) => {
  // Admins can manage all appointments
  if (user.role === "admin") return true;

  // Patients can manage only their own appointments
  if (user.role === "patient") {
    return appointment.patient.toString() === user.id;
  }

  // Doctors can manage only their own appointments
  if (user.role === "doctor") {
    return appointment.professional.toString() === user.id;
  }

  return false; // Other users are not allowed
};

// ================= BOOK APPOINTMENT =================

// Function to book a new appointment
exports.bookAppointment = async (req, res) => {
  try {
    // Only patients can book appointments
    if (req.user.role !== "patient") {
      return res.status(403).json({
        message: "Only patients can book appointments.",
      });
    }

    // Get the professional ID, date, time and reason from the request
    const { professionalId, date, startTime, reason } = req.body;

    // Check if all required information was provided
    if (!professionalId || !date || !startTime) {
      return res.status(400).json({
        message: "Professional, date and start time are required.",
      });
    }

    // Check if the professional ID has the correct format
    if (!mongoose.isValidObjectId(professionalId)) {
      return res.status(400).json({
        message: "Invalid professional ID.",
      });
    }

    // Check if the date and time are valid
    const validationError = validateAppointmentDateTime(date, startTime);

    // Stop if there is a date or time error
    if (validationError) {
      return res.status(400).json({ message: validationError });
    }

    // Find the professional in the database
    const professional = await User.findById(professionalId);

    // Patients only book doctors. Nurses are booked by doctors
    // through /api/nurse-requests.
    // Make sure the professional exists and is a doctor
    if (!professional || professional.role !== "doctor") {
      return res.status(404).json({
        message: "Doctor not found.",
      });
    }

    // Check if the doctor is active and can receive bookings
    if (professional.status !== "active") {
      return res.status(403).json({
        message: "This professional is not currently available for booking.",
      });
    }

    // Calculate the ending time of the appointment
    const endTime = addMinutes(startTime, APPOINTMENT_DURATION);

    // Check if the doctor already has another appointment at this time
    const conflict = await hasConflict(
      professionalId,
      date,
      startTime,
      endTime,
    );

    // Stop if another appointment already uses this time
    if (conflict) {
      return res.status(409).json({
        message: "This time slot overlaps with an existing appointment.",
      });
    }

    // Create a new appointment in the database
    const appointment = await Appointment.create({
      patient: req.user.id, // ID of the patient who booked
      professional: professionalId, // ID of the doctor
      professionalRole: professional.role, // Role of the professional
      date, // Appointment date
      startTime, // Appointment starting time
      endTime, // Appointment ending time
      reason: typeof reason === "string" ? reason.trim() : "", // Save the reason without extra spaces
      status: "pending", // New appointments wait for confirmation
    });

    // Send the new appointment with status 201 (created)
    return res.status(201).json({ appointment });
  } catch (err) {
    // Check if the database reports that this time is already booked
    if (err.code === 11000) {
      return res.status(409).json({
        message: "This time slot is already booked.",
      });
    }

    // Show the error in the console
    console.error("Booking error:", err);

    // Send an error message
    return res.status(500).json({
      message: "Booking failed.",
    });
  }
};

// ================= MY APPOINTMENTS =================

// Function to get the appointments of the current user
exports.myAppointments = async (req, res) => {
  try {
    let filter; // This will store the search conditions

    // If the user is a patient, show only their appointments
    if (req.user.role === "patient") {
      // Hide appointments the patient deleted from their history
      filter = { patient: req.user.id, hiddenByPatient: { $ne: true } };
    } else if (req.user.role === "doctor") {
      // If the user is a doctor, show appointments assigned to them
      filter = { professional: req.user.id };
    } else if (req.user.role === "admin") {
      // Admins can see all appointments
      filter = {};
    } else {
      // Other users are not allowed to access this list
      return res.status(403).json({ message: "Not allowed." });
    }

    // Find appointments and get extra information about the patient and doctor
    const appointments = await Appointment.find(filter)
      .populate("patient", "name email phone") // Get patient information
      .populate("professional", "name email specialty clinic role") // Get doctor information
      .sort({ date: 1, startTime: 1 }); // Sort by date and starting time

    // Send the list of appointments
    return res.json({ appointments });
  } catch (err) {
    // Show the error in the console
    console.error("Load appointments error:", err);

    // Send an error message
    return res.status(500).json({
      message: "Unable to load appointments.",
    });
  }
};

// ================= CANCEL APPOINTMENT =================

// Function to cancel an appointment
exports.cancelAppointment = async (req, res) => {
  try {
    // Find the appointment using its ID from the URL
    const appt = await Appointment.findById(req.params.id);

    // Check if the appointment exists
    if (!appt) {
      return res.status(404).json({
        message: "Appointment not found.",
      });
    }

    // Check if the current user is allowed to manage this appointment
    if (!canManageAppointment(appt, req.user)) {
      return res.status(403).json({ message: "Not allowed." });
    }

    // Check if the appointment is already cancelled
    if (appt.status === "cancelled") {
      return res.status(400).json({
        message: "Appointment is already cancelled.",
      });
    }

    // Completed appointments cannot be cancelled
    if (appt.status === "completed") {
      return res.status(400).json({
        message: "Completed appointments cannot be cancelled.",
      });
    }

    // Change the appointment status to cancelled
    appt.status = "cancelled";
    await appt.save(); // Save the change in the database

    // Return the updated appointment
    return res.json({ appointment: appt });
  } catch (err) {
    // Show the error in the console
    console.error("Cancel appointment error:", err);

    // Send an error message
    return res.status(500).json({
      message: "Cancel failed.",
    });
  }
};

// ================= DELETE COMPLETED APPOINTMENT (patient) =================
// Only hides it from the patient's list. The doctor's schedule and the
// medical records linked to it are not affected.

// Function to hide a completed appointment from the patient's history
exports.deleteAppointment = async (req, res) => {
  try {
    // Only patients can delete appointments from their history
    if (req.user.role !== "patient") {
      return res.status(403).json({
        message: "Only patients can delete appointments from their history.",
      });
    }

    // Check if the appointment ID has the correct format
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        message: "Invalid appointment ID.",
      });
    }

    // Find the appointment using its ID
    const appt = await Appointment.findById(req.params.id);

    // Check if the appointment exists and belongs to the current patient
    if (!appt || appt.patient.toString() !== req.user.id) {
      return res.status(404).json({
        message: "Appointment not found.",
      });
    }

    // Only completed appointments can be deleted from the history
    if (appt.status !== "completed") {
      return res.status(400).json({
        message: "Only completed appointments can be deleted.",
      });
    }

    // Hide the appointment from the patient's list
    appt.hiddenByPatient = true;
    await appt.save(); // Save the change in the database

    // Send a success message
    return res.json({ message: "Appointment deleted." });
  } catch (err) {
    // Show the error in the console
    console.error("Delete appointment error:", err);

    // Send an error message
    return res.status(500).json({
      message: "Delete failed.",
    });
  }
};

// ================= RESCHEDULE APPOINTMENT =================

// Function to change the date or time of an appointment
exports.rescheduleAppointment = async (req, res) => {
  try {
    // Get the new date and starting time from the request
    const { date, startTime } = req.body;

    // Check if the new date and time were provided
    if (!date || !startTime) {
      return res.status(400).json({
        message: "Date and time are required.",
      });
    }

    // Check if the new date and time are valid
    const validationError = validateAppointmentDateTime(date, startTime);

    // Stop if there is a date or time error
    if (validationError) {
      return res.status(400).json({ message: validationError });
    }

    // Find the appointment using its ID
    const appt = await Appointment.findById(req.params.id);

    // Check if the appointment exists
    if (!appt) {
      return res.status(404).json({
        message: "Appointment not found.",
      });
    }

    // Check if the current user can manage this appointment
    if (!canManageAppointment(appt, req.user)) {
      return res.status(403).json({ message: "Not allowed." });
    }

    // Cancelled and completed appointments cannot be changed
    if (["cancelled", "completed"].includes(appt.status)) {
      return res.status(400).json({
        message: "This appointment cannot be rescheduled.",
      });
    }

    // Calculate the new ending time
    const endTime = addMinutes(startTime, APPOINTMENT_DURATION);

    // Check if the new time conflicts with another appointment
    // The current appointment is ignored during this check
    const conflict = await hasConflict(
      appt.professional,
      date,
      startTime,
      endTime,
      appt._id,
    );

    // Stop if another appointment already uses this time
    if (conflict) {
      return res.status(409).json({
        message: "This time slot overlaps with an existing appointment.",
      });
    }

    // Update the appointment with the new date and time
    appt.date = date;
    appt.startTime = startTime;
    appt.endTime = endTime;
    appt.status = "pending"; // The appointment must be confirmed again

    await appt.save(); // Save the changes in the database

    // Return the updated appointment
    return res.json({ appointment: appt });
  } catch (err) {
    // Check if the database reports that this time is already booked
    if (err.code === 11000) {
      return res.status(409).json({
        message: "This time slot is already booked.",
      });
    }

    // Show the error in the console
    console.error("Reschedule error:", err);

    // Send an error message
    return res.status(500).json({
      message: "Reschedule failed.",
    });
  }
};

// ================= UPDATE APPOINTMENT STATUS =================

// Function to change the status of an appointment
exports.updateStatus = async (req, res) => {
  try {
    // Get the new status from the request
    const { status } = req.body;

    // Check if the status is one of the allowed values
    if (!["confirmed", "completed", "cancelled"].includes(status)) {
      return res.status(400).json({
        message: "Invalid status.",
      });
    }

    // Only doctors and admins can update appointment status
    if (!["doctor", "admin"].includes(req.user.role)) {
      return res.status(403).json({
        message: "Only doctors or admins can update appointment status.",
      });
    }

    // Find the appointment using its ID
    const appt = await Appointment.findById(req.params.id);

    // Check if the appointment exists
    if (!appt) {
      return res.status(404).json({
        message: "Appointment not found.",
      });
    }

    // Check if the current user is allowed to manage this appointment
    if (!canManageAppointment(appt, req.user)) {
      return res.status(403).json({ message: "Not allowed." });
    }

    // Do not allow changes if the appointment is already cancelled or completed
    if (["cancelled", "completed"].includes(appt.status)) {
      return res.status(400).json({
        message: "This appointment can no longer be updated.",
      });
    }

    // An appointment must be confirmed before it can be marked as completed
    if (status === "completed" && appt.status !== "confirmed") {
      return res.status(400).json({
        message: "Only confirmed appointments can be completed.",
      });
    }

    // Update the appointment status
    appt.status = status;
    await appt.save(); // Save the change in the database

    // Return the updated appointment
    return res.json({ appointment: appt });
  } catch (err) {
    // Show the error in the console
    console.error("Update appointment status error:", err);

    // Send an error message
    return res.status(500).json({
      message: "Update failed.",
    });
  }
};
