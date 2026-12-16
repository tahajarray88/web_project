const mongoose = require("mongoose");

const conversationSchema = new mongoose.Schema(
  {
    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    professional: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    professionalRole: {
      type: String,
      enum: ["doctor", "nurse"],
      required: true,
    },

    lastMessage: {
      type: String,
      default: "",
      maxlength: 2000,
    },

    lastMessageAt: {
      type: Date,
      default: null,
    },

    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  },
);

// One conversation per patient and professional
conversationSchema.index(
  {
    patient: 1,
    professional: 1,
  },
  {
    unique: true,
  },
);

module.exports = mongoose.model("Conversation", conversationSchema);
