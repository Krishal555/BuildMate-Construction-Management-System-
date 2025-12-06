import User from "../models/User.js";
import Otp from "../models/Otp.js";
import jwt from "jsonwebtoken";
import validator from "validator";
import { sendEmail } from "../utils/sendEmail.js";
import bcrypt from "bcryptjs"; // use bcryptjs for consistency

// JWT helper
const generateToken = (user) => {
  return jwt.sign(
    { userId: user._id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );
};

// =========================================
// 1) SEND OTP
// =========================================
export const sendOtp = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email || !validator.isEmail(email)) {
      return res.status(400).json({ success: false, message: "Invalid email format." });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ success: false, message: "Email already registered." });
    }

    // Delete previous OTPs
    await Otp.deleteMany({ email });

    const otpCode = Math.floor(100000 + Math.random() * 900000).toString();

    await Otp.create({ email, otp: otpCode });

    await sendEmail(email, "Your BuildMate OTP", `Your OTP is: ${otpCode}\nIt will expire in 5 minutes.`);

    return res.status(200).json({ success: true, message: "OTP sent successfully." });
  } catch (error) {
    console.error("OTP Error:", error?.message ?? error);
    return res.status(500).json({ success: false, message: "Failed to send OTP." });
  }
};

// =========================================
// 2) VERIFY OTP
// =========================================
export const verifyOtp = async (req, res) => {
  try {
    const { email, otp } = req.body;
    if (!email || !otp) return res.status(400).json({ success: false, message: "Email and OTP required." });

    const record = await Otp.findOne({ email }).sort({ createdAt: -1 });
    if (!record) return res.status(400).json({ success: false, message: "OTP expired or not found." });

    if (record.otp !== otp) return res.status(400).json({ success: false, message: "Invalid OTP." });

    // OTP verified → delete it
    await Otp.deleteMany({ email });

    return res.status(200).json({ success: true, message: "OTP verified successfully." });
  } catch (error) {
    console.error("Verify OTP Error:", error?.message ?? error);
    return res.status(500).json({ success: false, message: "OTP verification failed." });
  }
};

// =========================================
// 3) REGISTER
// =========================================
export const register = async (req, res) => {
  try {
    const { name, email, password, role, company } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: "All required fields must be filled." });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) return res.status(400).json({ success: false, message: "Email already registered." });

    // Ensure OTP was verified by checking no OTP record exists
    const otpRecord = await Otp.findOne({ email });
    if (otpRecord) return res.status(400).json({ success: false, message: "Please verify OTP before registering." });

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = new User({
      name,
      email,
      passwordHash: hashedPassword,
      role: role || "owner",
      company: company || "",
      verified: true,
    });

    await user.save();

    const token = generateToken(user);

    return res.status(201).json({
      success: true,
      message: "Registration successful.",
      token,
      user: { name: user.name, email: user.email, role: user.role },
    });
  } catch (error) {
    console.error("Register Error:", error?.message ?? error);
    return res.status(500).json({ success: false, message: "Failed to register user." });
  }
};

// =========================================
// 4) LOGIN
// =========================================
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ success: false, message: "Email and password required." });

    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ success: false, message: "User not found." });

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) return res.status(400).json({ success: false, message: "Invalid credentials." });

    const token = generateToken(user);

    return res.status(200).json({
      success: true,
      message: "Login successful.",
      token,
      user: { name: user.name, email: user.email, role: user.role },
    });
  } catch (error) {
    console.error("Login Error:", error?.message ?? error);
    return res.status(500).json({ success: false, message: "Failed to login user." });
  }
};

// =========================================
// 5) PROFILE & LOGOUT
// =========================================
export const getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.userId).select("-passwordHash");
    if (!user) return res.status(404).json({ success: false, message: "User not found." });
    return res.status(200).json({ success: true, user });
  } catch (error) {
    console.error("GetProfile Error:", error?.message ?? error);
    return res.status(500).json({ success: false, message: "Failed to fetch profile." });
  }
};

export const logout = async (req, res) => {
  return res.status(200).json({ success: true, message: "Logged out successfully." });
};
