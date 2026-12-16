const mongoose = require("mongoose");

const User = require("../models/User");
const Conversation = require("../models/Conversation");
const Message = require("../models/Message");

// ==========================================
// START A CONVERSATION
// POST /api/messages/conversations
// ==========================================

exports.startConversation = async (req, res) => {
  try {
    // Only patients are allowed to start conversations
    if (req.user.role !== "patient") {
      return res.status(403).json({
        message: "Only patients can start conversations.",
      });
    }

    // Get the doctor's ID from the request body
    const { professionalId } = req.body;

    // Check if the doctor's ID is valid
    if (!mongoose.isValidObjectId(professionalId)) {
      return res.status(400).json({
        message: "A valid professional ID is required.",
      });
    }

    // Patients only talk to doctors
    // Find an active doctor with this ID
    const professional = await User.findOne({
      _id: professionalId,
      role: "doctor",
      status: "active",
    }).select("_id role");

    // If the doctor does not exist or is not active, return an error
    if (!professional) {
      return res.status(404).json({
        message: "Active doctor not found.",
      });
    }

    // Check if a conversation already exists between this patient and doctor
    let conversation = await Conversation.findOne({
      patient: req.user.id,
      professional: professional._id,
    });

    // If no conversation exists, create a new one
    if (!conversation) {
      try {
        conversation = await Conversation.create({
          patient: req.user.id,
          professional: professional._id,
          professionalRole: professional.role,
        });
      } catch (error) {
        // Handle two simultaneous attempts to create the same conversation.
        // If the error is not about a duplicate record, throw it
        if (error.code !== 11000) {
          throw error;
        }

        // If another request already created it, find that conversation
        conversation = await Conversation.findOne({
          patient: req.user.id,
          professional: professional._id,
        });
      }
    }

    // Return the existing or newly created conversation
    return res.status(200).json({
      message: "Conversation ready.",
      conversation,
    });
  } catch (error) {
    // Show the error in the server console
    console.error("Start conversation error:", error);

    // Send an error response
    return res.status(500).json({
      message: "Unable to start conversation.",
    });
  }
};

// ==========================================
// GET MY CONVERSATIONS
// GET /api/messages/conversations
// ==========================================

exports.getConversations = async (req, res) => {
  try {
    // Start with an empty filter
    let filter = {};

    // If the user is a patient, show only their conversations
    if (req.user.role === "patient") {
      filter.patient = req.user.id;
    } else if (["doctor", "nurse"].includes(req.user.role)) {
      // If the user is a doctor or nurse, show their professional conversations
      filter.professional = req.user.id;
    } else {
      // Other users are not allowed to access private conversations
      return res.status(403).json({
        message: "You cannot access private conversations.",
      });
    }

    // Find conversations that match the filter
    const conversations = await Conversation.find(filter)
      // Get the patient's name instead of only their ID
      .populate("patient", "name")
      // Get the doctor's name, role, specialty, and qualification
      .populate("professional", "name role specialty qualification")
      // Show the most recent conversations first
      .sort({ lastMessageAt: -1, updatedAt: -1 });

    // Return the list of conversations
    return res.status(200).json({ conversations });
  } catch (error) {
    // Show the error in the server console
    console.error("Get conversations error:", error);

    // Send an error response
    return res.status(500).json({
      message: "Unable to load conversations.",
    });
  }
};

// ==========================================
// SEND A MESSAGE
// POST /api/messages/conversations/:id/messages
// ==========================================

exports.sendMessage = async (req, res) => {
  try {
    // Get the conversation ID from the URL and the message from the request body
    const { id } = req.params;
    const { content } = req.body;

    // Check if the conversation ID is valid
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        message: "Invalid conversation ID.",
      });
    }

    // Check that the message is text and is not empty
    if (typeof content !== "string" || !content.trim()) {
      return res.status(400).json({
        message: "Message content is required.",
      });
    }

    // Check that the message is not longer than 2000 characters
    if (content.trim().length > 2000) {
      return res.status(400).json({
        message: "Messages cannot exceed 2000 characters.",
      });
    }

    // Find the conversation using its ID
    const conversation = await Conversation.findById(id);

    // Check if the conversation exists and is active
    if (!conversation || !conversation.isActive) {
      return res.status(404).json({
        message: "Active conversation not found.",
      });
    }

    // Get the ID of the logged-in user
    const userId = req.user.id;

    // Check if the logged-in user is the patient in this conversation
    const isPatient =
      conversation.patient.toString() === userId && req.user.role === "patient";

    // Check if the logged-in user is the doctor or nurse in this conversation
    const isProfessional =
      conversation.professional.toString() === userId &&
      ["doctor", "nurse"].includes(req.user.role);

    // Only participants can send messages
    if (!isPatient && !isProfessional) {
      return res.status(403).json({
        message: "You are not a participant in this conversation.",
      });
    }

    // Create a new message in the database
    const message = await Message.create({
      conversation: conversation._id,
      sender: userId,
      content: content.trim(),
    });

    // Update the conversation with the latest message and its date
    conversation.lastMessage = content.trim();
    conversation.lastMessageAt = message.createdAt;

    // Save the updated conversation
    await conversation.save();

    // Get the sender's name and role
    await message.populate("sender", "name role");

    // Return the created message
    return res.status(201).json({
      message: "Message sent successfully.",
      data: message,
    });
  } catch (error) {
    // Show the error in the server console
    console.error("Send message error:", error);

    // Send an error response
    return res.status(500).json({
      message: "Unable to send message.",
    });
  }
};

// ==========================================
// GET CONVERSATION MESSAGES
// GET /api/messages/conversations/:id/messages
// ==========================================

exports.getMessages = async (req, res) => {
  try {
    // Get the conversation ID from the URL
    const { id } = req.params;

    // Check if the conversation ID is valid
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        message: "Invalid conversation ID.",
      });
    }

    // Find the conversation in the database
    const conversation = await Conversation.findById(id);

    // If the conversation does not exist, return an error
    if (!conversation) {
      return res.status(404).json({
        message: "Conversation not found.",
      });
    }

    // Get the ID of the logged-in user
    const userId = req.user.id;

    // Check if the logged-in user is the patient in this conversation
    const isPatient =
      conversation.patient.toString() === userId && req.user.role === "patient";

    // Check if the logged-in user is the doctor or nurse in this conversation
    const isProfessional =
      conversation.professional.toString() === userId &&
      ["doctor", "nurse"].includes(req.user.role);

    // Only participants can see the messages
    if (!isPatient && !isProfessional) {
      return res.status(403).json({
        message: "You are not a participant in this conversation.",
      });
    }

    // Get all messages from this conversation
    const messages = await Message.find({
      conversation: conversation._id,
    })
      // Get the sender's name and role
      .populate("sender", "name role")
      // Show the oldest messages first
      .sort({ createdAt: 1 });

    // Return the conversation ID and its messages
    return res.status(200).json({
      conversationId: conversation._id,
      messages,
    });
  } catch (error) {
    // Show the error in the server console
    console.error("Get messages error:", error);

    // Send an error response
    return res.status(500).json({
      message: "Unable to load messages.",
    });
  }
};

// ==========================================
// MARK MESSAGES AS READ
// PATCH /api/messages/conversations/:id/read
// ==========================================

exports.markMessagesAsRead = async (req, res) => {
  try {
    // Get the conversation ID from the URL
    const { id } = req.params;

    // Check if the conversation ID is valid
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        message: "Invalid conversation ID.",
      });
    }

    // Find the conversation in the database
    const conversation = await Conversation.findById(id);

    // If the conversation does not exist, return an error
    if (!conversation) {
      return res.status(404).json({
        message: "Conversation not found.",
      });
    }

    // Get the ID of the logged-in user
    const userId = req.user.id;

    // Check if the logged-in user is the patient in this conversation
    const isPatient =
      conversation.patient.toString() === userId && req.user.role === "patient";

    // Check if the logged-in user is the doctor or nurse in this conversation
    const isProfessional =
      conversation.professional.toString() === userId &&
      ["doctor", "nurse"].includes(req.user.role);

    // Only participants can mark messages as read
    if (!isPatient && !isProfessional) {
      return res.status(403).json({
        message: "You are not a participant in this conversation.",
      });
    }

    // Mark as read all unread messages sent by the other participant
    const result = await Message.updateMany(
      {
        conversation: conversation._id,
        sender: { $ne: userId },
        isRead: false,
      },
      {
        $set: {
          // Change the message status to read
          isRead: true,
          // Save the date and time when the message was read
          readAt: new Date(),
        },
      },
    );

    // Return how many messages were updated
    return res.status(200).json({
      message: "Messages marked as read.",
      modifiedCount: result.modifiedCount,
    });
  } catch (error) {
    // Show the error in the server console
    console.error("Mark messages as read error:", error);

    // Send an error response
    return res.status(500).json({
      message: "Unable to mark messages as read.",
    });
  }
};
