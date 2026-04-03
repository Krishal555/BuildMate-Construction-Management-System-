import jwt from "jsonwebtoken";
import User from "../models/User.js";

// Protect middleware: verifies JWT and attaches user info to req.user
export const protect = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(" ")[1];
    if (!token) {
      return res
        .status(401)
        .json({ success: false, message: "Unauthorized: No token provided." });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Attach user info to request (both _id and userId for consistency)
    req.user = {
      _id: decoded.userId,
      userId: decoded.userId,
      role: decoded.role,
      name: decoded.name,
    };

    // If name is missing from legacy tokens, fetch it
    if (!req.user.name) {
      const user = await User.findById(decoded.userId).select("name");
      if (user) req.user.name = user.name;
    }

    next();
  } catch (err) {
    console.error("Auth Middleware Error:", err.message);
    return res
      .status(401)
      .json({ success: false, message: "Unauthorized: Invalid token." });
  }
};

// Authorize middleware: restrict access based on roles
export const authorize = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) {
    return res
      .status(403)
      .json({ success: false, message: "Forbidden: Insufficient permissions." });
  }
  next();
};
