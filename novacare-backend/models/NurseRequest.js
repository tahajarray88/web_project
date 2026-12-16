const mongoose = require("mongoose");

// A doctor books a nurse for a task (vitals, injection, dressing, ...).
// The nurse accepts or declines, then marks the task as done.
const nurseRequestSchema = new mongoose.Schema(
  {
    doctor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    nurse: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    // Optional: the patient appointment this task is for
    appointment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Appointment",
      default: null,
    },

    // What the doctor wants the nurse to do
    task: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },

    // Extra details for the nurse
    instructions: {
      type: String,
      default: "",
      trim: true,
      maxlength: 1000,
    },

    date: {
      type: String,
      required: true,
    },

    startTime: {
      type: String,
      required: true,
    },

    endTime: {
      type: String,
      required: true,
    },

    // pending -> confirmed (nurse accepts) -> completed
    // cancelled = declined by the nurse or cancelled by the doctor
    status: {
      type: String,
      enum: ["pending", "confirmed", "cancelled", "completed"],
      default: "pending",
    },
  },
  {
    timestamps: true,
  },
);

// Prevent two active requests for the same nurse at the same start time
nurseRequestSchema.index(
  {
    nurse: 1,
    date: 1,
    startTime: 1,
  },
  {
    unique: true,
    partialFilterExpression: {
      status: { $in: ["pending", "confirmed"] },
    },
  },
);

module.exports = mongoose.model("NurseRequest", nurseRequestSchema);
