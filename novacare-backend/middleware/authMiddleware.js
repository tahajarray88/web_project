const jwt = require("jsonwebtoken");
const User = require("../models/User");

module.exports = async function protect(req, res, next) {
  const header = req.headers.authorization || "";

  // 1. Check if the token exists
  if (!header.startsWith("Bearer ")) {
    return res.status(401).json({
      message: "No token provided.",
    });
  }

  const token = header.slice(7).trim();

  if (!token) {
    return res.status(401).json({
      message: "No token provided.",
    });
  }

  // 2. Verify the token
  let decoded;

  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch (error) {
    return res.status(401).json({
      message: "Invalid or expired token.",
    });
  }

  // 3. Check the current account in MongoDB
  try {
    const user = await User.findById(decoded.id).select("_id role status");

    if (!user) {
      return res.status(401).json({
        message: "Account not found.",
      });
    }

    // 4. Only active accounts can access protected routes
    if (user.status !== "active") {
      return res.status(403).json({
        message:
          "Your account is not active. Please contact the administrator.",
      });
    }

    // 5. Use the latest database information
    req.user = {
      id: user._id.toString(),
      _id: user._id.toString(),
      role: user.role,
    };

    next();
  } catch (error) {
    console.error("Authentication error:", error);

    return res.status(500).json({
      message: "Authentication failed. Please try again.",
    });
  }
};
