const express = require("express"); // Import Express
const router = express.Router(); // Create a new router

// Import the middleware to check if the user is logged in
const protect = require("../middleware/authMiddleware");

// Import the functions from the message controller
const {
  startConversation, // Start a new conversation
  getConversations, // Get all conversations of the logged-in user
  sendMessage, // Send a message
  getMessages, // Get messages from a conversation
  markMessagesAsRead, // Mark received messages as read
} = require("../controllers/messageController");

// All messaging routes require the user to be logged in
router.use(protect);

// Start a new conversation
router.post("/conversations", startConversation);

// Get all conversations of the current user
router.get("/conversations", getConversations);

// Send a message in a specific conversation using its ID
router.post("/conversations/:id/messages", sendMessage);

// Get all messages from a specific conversation using its ID
router.get("/conversations/:id/messages", getMessages);

// Mark received messages in a conversation as read
router.patch("/conversations/:id/read", markMessagesAsRead);

// Export the router so it can be used in other files
module.exports = router;
