const mongoose = require("mongoose");
const User = require("../models/User");
const Appointment = require("../models/Appointment");

// Remove special characters that could change the search pattern
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Convert a time like 09:30 into minutes
const timeToMinutes = (time) => {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
};

// Check if the date is correct and really exists
const isValidDate = (date) => {
  // Check if the date follows YYYY-MM-DD format
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;

  // Convert the date into a JavaScript Date object
  const parsed = new Date(`${date}T00:00:00.000Z`);

  // Check if the date is valid and matches the original date
  return (
    !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === date
  );
};

// Only show public information about doctors
const PUBLIC_PROFILE_FIELDS =
  "name role specialty qualification yearsExperience clinic city country";

// ==========================================
// LIST ACTIVE DOCTORS
// (patients only see doctors; nurses are booked by doctors)
// ==========================================

exports.listProfessionals = async (req, res) => {
  try {
    // Get the specialty and search text from the URL
    const { specialty, search } = req.query;

    // Show only active doctors
    const filter = {
      role: "doctor",
      status: "active",
    };

    // If a specialty is provided, filter doctors by specialty
    if (specialty) {
      const safeSpecialty = escapeRegex(String(specialty));
      filter.specialty = new RegExp(safeSpecialty, "i");
    }

    // If a search text is provided, search by name or specialty
    if (search) {
      const safeSearch = escapeRegex(String(search));

      filter.$or = [
        { name: new RegExp(safeSearch, "i") },
        { specialty: new RegExp(safeSearch, "i") },
      ];
    }

    // Find doctors that match the filters
    const professionals = await User.find(filter)
      // Return only the public profile fields
      .select(PUBLIC_PROFILE_FIELDS)
      // Sort doctors by name in alphabetical order
      .sort({ name: 1 });

    // Send the list of doctors to the client
    return res.json({ professionals });
  } catch (err) {
    // Show the error in the server console
    console.error("List professionals error:", err.message);

    // Send an error response
    return res.status(500).json({
      message: "Unable to load professionals.",
    });
  }
};

// ==========================================
// GET ONE ACTIVE DOCTOR
// ==========================================

exports.getProfessional = async (req, res) => {
  try {
    // Get the doctor's ID from the URL
    const { id } = req.params;

    // Check if the ID has the correct MongoDB format
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        message: "Invalid professional ID.",
      });
    }

    // Find an active doctor with this ID
    const professional = await User.findOne({
      _id: id,
      role: "doctor",
      status: "active",
    }).select(PUBLIC_PROFILE_FIELDS);

    // If the doctor does not exist, return an error
    if (!professional) {
      return res.status(404).json({
        message: "Professional not found.",
      });
    }

    // Send the doctor's public information
    return res.json({ professional });
  } catch (err) {
    // Show the error in the server console
    console.error("Get professional error:", err.message);

    // Send an error response
    return res.status(500).json({
      message: "Unable to load professional.",
    });
  }
};

// ==========================================
// GET DOCTOR AVAILABILITY
// ==========================================

exports.getAvailability = async (req, res) => {
  try {
    // Get the doctor's ID from the URL and the date from the query
    const { id } = req.params;
    const { date } = req.query;

    // Check if the doctor's ID is valid
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        message: "Invalid professional ID.",
      });
    }

    // Check if the date exists and has the correct format
    if (!date || !isValidDate(date)) {
      return res.status(400).json({
        message: "A valid date in YYYY-MM-DD format is required.",
      });
    }

    // Find an active doctor with this ID
    const professional = await User.findOne({
      _id: id,
      role: "doctor",
      status: "active",
    }).select("_id");

    // If the doctor does not exist, return an error
    if (!professional) {
      return res.status(404).json({
        message: "Professional not found.",
      });
    }

    // Working hours: 09:00 to 17:00
    // Appointment duration: 30 minutes
    const allSlots = [];

    // Create all appointment time slots, starting at 09:00
    for (let minutes = 9 * 60; minutes < 17 * 60; minutes += 30) {
      // Get the hour from the total minutes
      const hours = Math.floor(minutes / 60);

      // Get the remaining minutes
      const remainingMinutes = minutes % 60;

      // Convert the time into HH:mm format and add it to the list
      allSlots.push(
        `${String(hours).padStart(2, "0")}:${String(remainingMinutes).padStart(
          2,
          "0",
        )}`,
      );
    }

    // Retrieve all appointments that occupy time on this date
    const appointments = await Appointment.find({
      professional: professional._id,
      date,
      // Only pending and confirmed appointments block a time slot
      status: { $in: ["pending", "confirmed"] },
    }).select("startTime endTime");

    // A slot is unavailable if it overlaps any existing appointment
    const available = allSlots.filter((slot) => {
      // Get the start and end time of the current slot in minutes
      const slotStart = timeToMinutes(slot);
      const slotEnd = slotStart + 30;

      // Check if the slot overlaps with an existing appointment
      return !appointments.some((appointment) => {
        const appointmentStart = timeToMinutes(appointment.startTime);
        const appointmentEnd = timeToMinutes(appointment.endTime);

        // Return true if the two time periods overlap
        return slotStart < appointmentEnd && slotEnd > appointmentStart;
      });
    });

    // Get the start times of all booked appointments
    const booked = appointments.map((appointment) => appointment.startTime);

    // Send the date, available slots, and booked slots
    return res.json({
      date,
      available,
      booked,
    });
  } catch (err) {
    // Show the error in the server console
    console.error("Get availability error:", err.message);

    // Send an error response
    return res.status(500).json({
      message: "Unable to load availability.",
    });
  }
};
