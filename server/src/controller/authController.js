import User from "../models/User.js";
import Otp from "../models/Otp.js";
import jwt from "jsonwebtoken";
import validator from "validator";
import { sendEmail } from "../utils/sendEmail.js";
import bcrypt from "bcryptjs";

// JWT Helper
const generateToken = (user) =>
  jwt.sign({ userId: user._id, role: user.role, name: user.name }, process.env.JWT_SECRET, {
    expiresIn: "7d",
  });

// SEND OTP
export const sendOtp = async (req, res) => {
  try {
    const { email, type } = req.body;

    if (!email || !type)
      return res.status(400).json({ message: "Email and type are required" });

    if (!["register", "forgotPassword"].includes(type))
      return res.status(400).json({ message: "Invalid OTP type" });

    // Check if user exists
    const existingUser = await User.findOne({ email });

    if (type === "register" && existingUser) {
      return res.status(400).json({ message: "Email already registered." });
    }

    if (type === "forgotPassword" && !existingUser) {
      return res.status(404).json({ message: "User not found." });
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();

    // Remove old OTPs
    await Otp.deleteMany({ email, type });

    // Save new OTP
    await Otp.create({
      email,
      otp,
      type,
      expiresAt: new Date(Date.now() + 5 * 60 * 1000),
    });

    // **Pass type properly to sendEmail**
    const emailSent = await sendEmail(email, type, otp);
    if (!emailSent)
      return res.status(500).json({ message: "Failed to send OTP email" });

    console.log(`OTP sent to ${email} (${type}): ${otp}`);
    res.status(200).json({ success: true, message: "OTP sent successfully" });
  } catch (err) {
    console.error("Send OTP Error:", err);
    res.status(500).json({ message: "Failed to send OTP" });
  }
};



// VERIFY OTP
export const verifyOtp = async (req, res) => {
  try {
    const { email, otp } = req.body;
    if (!email || !otp)
      return res.status(400).json({ success: false, message: "Email & OTP required." });

    const record = await Otp.findOne({ email }).sort({ createdAt: -1 });
    if (!record) return res.status(400).json({ success: false, message: "OTP expired." });
    if (record.otp !== otp)
      return res.status(400).json({ success: false, message: "Invalid OTP." });

    record.verified = true;
    await record.save();
    res.status(200).json({ success: true, message: "OTP verified successfully." });
  } catch (err) {
    console.error("Verify OTP Error:", err);
    res.status(500).json({ success: false, message: "OTP verification failed." });
  }
};

// REGISTER
export const register = async (req, res) => {
  try {
    const { name, email, password, role, company } = req.body;
    if (!name || !email || !password || !role)
      return res.status(400).json({ success: false, message: "All fields required." });

    const validRoles = ["client", "project_manager", "engineer", "supplier"];
    if (!validRoles.includes(role)) {
      return res.status(400).json({ success: false, message: "Invalid role selected." });
    }

    if (await User.findOne({ email }))
      return res.status(400).json({ success: false, message: "Email already registered." });

    const otpRecord = await Otp.findOne({ email, verified: true });
    if (!otpRecord) return res.status(400).json({ success: false, message: "Verify OTP first." });

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({
      name,
      email,
      passwordHash,
      role: role || "client",
      company: company || "",
      verified: true,
    });

    await Otp.deleteMany({ email });
    const token = generateToken(user);

    res.status(201).json({
      success: true,
      message: "Registration successful.",
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        company: user.company,
        phone: user.phone,
        profilePicture: user.profilePicture,
        notificationSettings: user.notificationSettings,
        accessibilitySettings: user.accessibilitySettings
      },
    });
  } catch (err) {
    console.error("Register Error:", err);
    res.status(500).json({ success: false, message: "Failed to register." });
  }
};

// LOGIN
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password)
      return res.status(400).json({ success: false, message: "Email & password required." });

    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ success: false, message: "User not found." });

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) return res.status(400).json({ success: false, message: "Invalid credentials." });

    const token = generateToken(user);
    res.status(200).json({
      success: true,
      message: "Login successful.",
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        company: user.company,
        phone: user.phone,
        profilePicture: user.profilePicture,
        notificationSettings: user.notificationSettings,
        accessibilitySettings: user.accessibilitySettings
      },
    });
  } catch (err) {
    console.error("Login Error:", err);
    res.status(500).json({ success: false, message: "Failed to login." });
  }
};

// GET PROFILE
export const getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.userId).select("-passwordHash");
    if (!user) return res.status(404).json({ success: false, message: "User not found." });
    res.status(200).json({ success: true, user });
  } catch (err) {
    console.error("GetProfile Error:", err);
    res.status(500).json({ success: false, message: "Failed to fetch profile." });
  }
};

// UPDATE PROFILE
export const updateProfile = async (req, res) => {
  try {
    const { name, email, company, phone, profilePicture, notificationSettings, accessibilitySettings } = req.body;
    const user = await User.findById(req.user.userId);

    if (!user) return res.status(404).json({ success: false, message: "User not found." });

    if (name) user.name = name;
    if (email) {
      const existingUser = await User.findOne({ email, _id: { $ne: user._id } });
      if (existingUser) return res.status(400).json({ success: false, message: "Email already in use." });
      user.email = email;
    }
    if (company !== undefined) user.company = company;
    if (phone !== undefined) user.phone = phone;
    if (profilePicture !== undefined) user.profilePicture = profilePicture;
    if (notificationSettings !== undefined) user.notificationSettings = notificationSettings;
    if (accessibilitySettings !== undefined) user.accessibilitySettings = accessibilitySettings;

    await user.save();

    res.status(200).json({
      success: true,
      message: "Profile updated successfully.",
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        company: user.company,
        phone: user.phone,
        profilePicture: user.profilePicture,
        notificationSettings: user.notificationSettings,
        accessibilitySettings: user.accessibilitySettings
      }
    });
  } catch (err) {
    console.error("UpdateProfile Error:", err);
    res.status(500).json({ success: false, message: "Failed to update profile." });
  }
};

// LOGOUT
export const logout = async (req, res) => res.status(200).json({ success: true, message: "Logged out." });

// RESET PASSWORD
export const resetPassword = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password)
      return res.status(400).json({ success: false, message: "Email & new password required." });

    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ success: false, message: "User not found." });

    const otpRecord = await Otp.findOne({ email, verified: true }).sort({ createdAt: -1 });
    if (!otpRecord) return res.status(400).json({ success: false, message: "OTP not verified." });

    user.passwordHash = await bcrypt.hash(password, 10);
    await user.save();
    await Otp.deleteMany({ email });

    res.status(200).json({ success: true, message: "Password reset successful." });
  } catch (err) {
    console.error("ResetPassword Error:", err);
    res.status(500).json({ success: false, message: "Failed to reset password." });
  }
};

// UPDATE PASSWORD
export const updatePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user.userId);

    if (!user) return res.status(404).json({ success: false, message: "User not found." });

    const isMatch = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!isMatch) return res.status(400).json({ success: false, message: "Incorrect current password." });

    user.passwordHash = await bcrypt.hash(newPassword, 10);
    await user.save();

    res.status(200).json({ success: true, message: "Password updated successfully." });
  } catch (err) {
    console.error("UpdatePassword Error:", err);
    res.status(500).json({ success: false, message: "Failed to update password." });
  }
};

