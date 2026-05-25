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
      activeMode: decoded.role,
      name: decoded.name,
      email: decoded.email,
    };

    // Fetch DB-backed fields so activeMode and legacy tokens stay synchronized.
    {
      const user = await User.findById(decoded.userId).select("name email role activeMode verified");
      if (user) {
        if (!req.user.name) req.user.name = user.name;
        if (!req.user.email) req.user.email = user.email;
        req.user.role = user.role;
        req.user.activeMode = user.activeMode || user.role;
        req.user.verified = user.verified;
      }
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

// Check if user is verified (Required for Suppliers and Engineers to do CRUD)
export const isVerified = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.userId).select("verified role");
    if (!user) return res.status(404).json({ success: false, message: "User not found." });

    // Admins are always verified, Clients/PMs are verified by default in our current logic
    // But we block Suppliers and Engineers specifically if they aren't approved
    if (["supplier", "engineer"].includes(user.role) && !user.verified) {
      return res.status(403).json({
        success: false,
        message: "Forbidden: Your account is pending admin verification. Please wait for approval to perform this action."
      });
    }

    next();
  } catch (err) {
    res.status(500).json({ success: false, message: "Server error", error: err.message });
  }
};
