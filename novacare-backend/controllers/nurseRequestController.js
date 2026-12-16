const mongoose = require("mongoose");

const User = require("../models/User");
const Appointment = require("../models/Appointment");
const NurseRequest = require("../models/NurseRequest");

// Working hours (same as the doctors): 09:00 to 17:00, 30-minute steps
// Set the start and end of the working day in minutes
const DAY_START = 9 * 60;
const DAY_END = 17 * 60;

// Each time slot is 30 minutes
const STEP = 30;

// Allowed task durations in minutes
const ALLOWED_DURATIONS = [30, 60, 90, 120];

// Fields that can be shown about a nurse
const NURSE_FIELDS =
  "name role specialty qualification yearsExperience clinic city";

// ---------- helpers ----------

// Convert a time like 09:30 into minutes
const timeToMinutes = (time) => {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
};

// Convert total minutes into a time like 09:30
const minutesToTime = (total) => {
  const hh = String(Math.floor(total / 60)).padStart(2, "0");
  const mm = String(total % 60).padStart(2, "0");
  return `${hh}:${mm}`;
};

// Check if the date has the correct format and really exists
const isValidDate = (date) => {
  // Check that the date is text and follows YYYY-MM-DD format
  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return false;
  }

  // Convert the date into a JavaScript Date object
  const parsed = new Date(`${date}T00:00:00.000Z`);

  // Check that the date is valid and matches the original date
  return (
    !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === date
  );
};

// Get the duration and check if it is allowed
const parseDuration = (value) => {
  // Use 30 minutes if no duration is provided
  const duration = value === undefined ? STEP : Number(value);

  // Return the duration if it is allowed, otherwise return null
  return ALLOWED_DURATIONS.includes(duration) ? duration : null;
};

// Returns an error message, or null when everything is valid
const validateRequestTime = (date, startTime, duration) => {
  // Check if the date and time have the correct format
  if (
    !isValidDate(date) ||
    typeof startTime !== "string" ||
    !/^([01]\d|2[0-3]):[0-5]\d$/.test(startTime)
  ) {
    return "Invalid date or time format.";
  }

  // Convert the start time into minutes
  const start = timeToMinutes(startTime);

  // Check that the time starts on a 30-minute step and fits in working hours
  if (start % STEP !== 0 || start < DAY_START || start + duration > DAY_END) {
    return "The task must fit inside working hours (09:00 - 17:00).";
  }

  // Get the year, month, and day from the date
  const [year, month, day] = date.split("-").map(Number);

  // Get the hour and minutes from the start time
  const [hours, minutes] = startTime.split(":").map(Number);

  // Create the requested date and time
  const requested = new Date(year, month - 1, day, hours, minutes);

  // Do not allow requests for a past time
  if (requested <= new Date()) {
    return "The request must be scheduled in the future.";
  }

  // Return null if everything is valid
  return null;
};

// Does the nurse already have an active request overlapping this time?
const hasConflict = (nurseId, date, startTime, endTime) =>
  NurseRequest.findOne({
    nurse: nurseId,
    date,
    // Only pending and confirmed requests block the nurse's time
    status: { $in: ["pending", "confirmed"] },
    // Find requests that overlap with the requested time
    startTime: { $lt: endTime },
    endTime: { $gt: startTime },
  });

// Add doctor, nurse, and appointment information to a request
const populateRequest = (query) =>
  query
    // Get the doctor's name, specialty, and clinic
    .populate("doctor", "name specialty clinic")
    // Get the nurse's name, specialty, and clinic
    .populate("nurse", "name specialty clinic")
    // Get the linked appointment and the patient's name
    .populate({
      path: "appointment",
      select: "date startTime reason patient",
      populate: { path: "patient", select: "name" },
    });

// ==========================================
// LIST ACTIVE NURSES (doctors only)
// GET /api/nurse-requests/nurses
// ==========================================

exports.listNurses = async (req, res) => {
  try {
    // Find all active nurses
    const nurses = await User.find({ role: "nurse", status: "active" })
      // Return only the nurse fields we need
      .select(NURSE_FIELDS)
      // Sort nurses by name in alphabetical order
      .sort({ name: 1 });

    // Send the list of nurses
    return res.json({ nurses });
  } catch (err) {
    // Show the error in the server console
    console.error("List nurses error:", err.message);

    // Send an error response
    return res.status(500).json({ message: "Unable to load nurses." });
  }
};

// ==========================================
// NURSE AVAILABILITY (doctors only)
// GET /api/nurse-requests/nurses/:id/availability?date=YYYY-MM-DD&duration=30
// ==========================================

exports.getNurseAvailability = async (req, res) => {
  try {
    // Get the nurse ID from the URL and the date from the query
    const { id } = req.params;
    const { date } = req.query;

    // Check if the nurse ID is valid
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid nurse ID." });
    }

    // Check if the date is valid
    if (!isValidDate(date)) {
      return res.status(400).json({
        message: "A valid date in YYYY-MM-DD format is required.",
      });
    }

    // Get the requested duration
    const duration = parseDuration(req.query.duration);

    // Check if the duration is allowed
    if (!duration) {
      return res.status(400).json({
        message: "Duration must be 30, 60, 90 or 120 minutes.",
      });
    }

    // Find an active nurse with this ID
    const nurse = await User.findOne({
      _id: id,
      role: "nurse",
      status: "active",
    }).select("_id");

    // If the nurse does not exist, return an error
    if (!nurse) {
      return res.status(404).json({ message: "Nurse not found." });
    }

    // Get all pending and confirmed requests for this nurse on this date
    const busy = await NurseRequest.find({
      nurse: nurse._id,
      date,
      status: { $in: ["pending", "confirmed"] },
    }).select("startTime endTime");

    // This array will contain the available time slots
    const available = [];

    // Check each possible start time during working hours
    for (let start = DAY_START; start + duration <= DAY_END; start += STEP) {
      // Calculate when the task will end
      const end = start + duration;

      // Check if this time overlaps with an existing request
      const overlaps = busy.some(
        (r) =>
          start < timeToMinutes(r.endTime) && end > timeToMinutes(r.startTime),
      );

      // Add the time to the list if there is no overlap
      if (!overlaps) available.push(minutesToTime(start));
    }

    // Send the date, duration, and available time slots
    return res.json({ date, duration, available });
  } catch (err) {
    // Show the error in the server console
    console.error("Nurse availability error:", err.message);

    // Send an error response
    return res.status(500).json({ message: "Unable to load availability." });
  }
};

// ==========================================
// BOOK A NURSE (doctors only)
// POST /api/nurse-requests
// ==========================================

exports.createRequest = async (req, res) => {
  try {
    // Get the booking information from the request body
    const { nurseId, date, startTime, task, instructions, appointmentId } =
      req.body;

    // Check that the required information is provided
    if (!nurseId || !date || !startTime || !task) {
      return res.status(400).json({
        message: "Nurse, date, start time and task are required.",
      });
    }

    // Check if the nurse ID is valid
    if (!mongoose.isValidObjectId(nurseId)) {
      return res.status(400).json({ message: "Invalid nurse ID." });
    }

    // Remove extra spaces from the task
    const cleanTask = String(task).trim();

    // Check that the task is not empty and is not too long
    if (!cleanTask || cleanTask.length > 120) {
      return res.status(400).json({
        message: "The task is required and must be under 120 characters.",
      });
    }

    // Clean the instructions or use an empty string
    const cleanInstructions =
      typeof instructions === "string" ? instructions.trim() : "";

    // Check that the instructions are not too long
    if (cleanInstructions.length > 1000) {
      return res.status(400).json({
        message: "Instructions cannot exceed 1000 characters.",
      });
    }

    // Get the requested task duration
    const duration = parseDuration(req.body.duration);

    // Check if the duration is allowed
    if (!duration) {
      return res.status(400).json({
        message: "Duration must be 30, 60, 90 or 120 minutes.",
      });
    }

    // Check if the date, time, and duration are valid
    const timeError = validateRequestTime(date, startTime, duration);

    // If there is an error, return it
    if (timeError) {
      return res.status(400).json({ message: timeError });
    }

    // Find an active nurse with this ID
    const nurse = await User.findOne({
      _id: nurseId,
      role: "nurse",
      status: "active",
    }).select("_id");

    // If the nurse does not exist, return an error
    if (!nurse) {
      return res.status(404).json({ message: "Nurse not found." });
    }

    // Optional link to one of the doctor's own patient appointments
    // Start with no linked appointment
    let linkedAppointment = null;

    // If an appointment ID was provided, check it
    if (appointmentId) {
      // Check if the appointment ID is valid
      if (!mongoose.isValidObjectId(appointmentId)) {
        return res.status(400).json({ message: "Invalid appointment ID." });
      }

      // Find the appointment and get the required fields
      const appointment = await Appointment.findById(appointmentId).select(
        "professional status",
      );

      // Check that the appointment exists, belongs to this doctor, and is not cancelled
      if (
        !appointment ||
        appointment.professional.toString() !== req.user.id ||
        appointment.status === "cancelled"
      ) {
        return res.status(404).json({
          message: "Appointment not found.",
        });
      }

      // Save the appointment ID to link it to the nurse request
      linkedAppointment = appointment._id;
    }

    // Calculate the end time using the start time and duration
    const endTime = minutesToTime(timeToMinutes(startTime) + duration);

    // Check if the nurse already has another request at this time
    const conflict = await hasConflict(nurse._id, date, startTime, endTime);

    // If the nurse is already busy, do not create the request
    if (conflict) {
      return res.status(409).json({
        message: "This nurse is already booked during that time.",
      });
    }

    // Create the new nurse request
    const request = await NurseRequest.create({
      doctor: req.user.id,
      nurse: nurse._id,
      appointment: linkedAppointment,
      task: cleanTask,
      instructions: cleanInstructions,
      date,
      startTime,
      endTime,
      status: "pending",
    });

    // Get the request with doctor, nurse, and appointment details
    const populated = await populateRequest(NurseRequest.findById(request._id));

    // Return the new request
    return res.status(201).json({ request: populated });
  } catch (err) {
    // Handle a duplicate booking error
    if (err.code === 11000) {
      return res.status(409).json({
        message: "This nurse is already booked at that time.",
      });
    }

    // Show the error in the server console
    console.error("Create nurse request error:", err);

    // Send an error response
    return res.status(500).json({ message: "Unable to book the nurse." });
  }
};

// ==========================================
// MY REQUESTS
// doctor -> requests I made, nurse -> requests sent to me
// GET /api/nurse-requests/mine
// ==========================================

exports.myRequests = async (req, res) => {
  try {
    // Create a filter based on the logged-in user's role
    let filter;

    // Doctors see the requests they created
    if (req.user.role === "doctor") {
      filter = { doctor: req.user.id };
    } else if (req.user.role === "nurse") {
      // Nurses see the requests sent to them
      filter = { nurse: req.user.id };
    } else if (req.user.role === "admin") {
      // Admins can see all requests
      filter = {};
    } else {
      // Other users cannot access these requests
      return res.status(403).json({ message: "Not allowed." });
    }

    // Find the requests and sort them by date and start time
    const requests = await populateRequest(NurseRequest.find(filter)).sort({
      date: 1,
      startTime: 1,
    });

    // Send the list of requests
    return res.json({ requests });
  } catch (err) {
    // Show the error in the server console
    console.error("Load nurse requests error:", err);

    // Send an error response
    return res.status(500).json({ message: "Unable to load requests." });
  }
};

// ==========================================
// UPDATE STATUS
// nurse:  pending -> confirmed | cancelled (decline)
//         confirmed -> completed | cancelled
// doctor: pending | confirmed -> cancelled
// PATCH /api/nurse-requests/:id/status
// ==========================================

exports.updateStatus = async (req, res) => {
  try {
    // Get the request ID from the URL and the new status from the body
    const { id } = req.params;
    const { status } = req.body;

    // Check if the request ID is valid
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid request ID." });
    }

    // Only allow these three status values
    if (!["confirmed", "completed", "cancelled"].includes(status)) {
      return res.status(400).json({ message: "Invalid status." });
    }

    // Find the nurse request in the database
    const request = await NurseRequest.findById(id);

    // If the request does not exist, return an error
    if (!request) {
      return res.status(404).json({ message: "Request not found." });
    }

    // Check if the logged-in user is the nurse who received the request
    const isNurse =
      req.user.role === "nurse" && request.nurse.toString() === req.user.id;

    // Check if the logged-in user is the doctor who created the request
    const isDoctor =
      req.user.role === "doctor" && request.doctor.toString() === req.user.id;

    // Only the nurse or doctor involved can update the request
    if (!isNurse && !isDoctor) {
      return res.status(403).json({ message: "Not allowed." });
    }

    // Do not allow changes to requests that are already cancelled or completed
    if (["cancelled", "completed"].includes(request.status)) {
      return res.status(400).json({
        message: "This request can no longer be updated.",
      });
    }

    // Doctors can only cancel their own requests
    if (isDoctor && status !== "cancelled") {
      return res.status(403).json({
        message: "Doctors can only cancel their own requests.",
      });
    }

    // Only pending requests can be confirmed
    if (status === "confirmed" && request.status !== "pending") {
      return res.status(400).json({
        message: "Only pending requests can be accepted.",
      });
    }

    // Only confirmed requests can be marked as completed
    if (status === "completed" && request.status !== "confirmed") {
      return res.status(400).json({
        message: "Only accepted requests can be completed.",
      });
    }

    // Save the new status
    request.status = status;
    await request.save();

    // Get the updated request with doctor, nurse, and appointment details
    const populated = await populateRequest(NurseRequest.findById(request._id));

    // Return the updated request
    return res.json({ request: populated });
  } catch (err) {
    // Show the error in the server console
    console.error("Update nurse request error:", err);

    // Send an error response
    return res.status(500).json({ message: "Update failed." });
  }
};
