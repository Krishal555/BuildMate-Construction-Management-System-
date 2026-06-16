import User from "../models/User.js";
import SupplierVerification from "../models/SupplierVerification.js";
import Notification from "../models/Notification.js";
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

// Regex Patterns
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
const PHONE_REGEX = /^\d{10}$/;

const getAllowedUserModes = (user) => {
  const allowed = ["client"];
  if (user?.verified && user?.role && user.role !== "client") {
    allowed.push(user.role);
  }
  return allowed;
};

const validateModeChange = (user, requestedMode) => {
  if (!requestedMode) return { valid: true };
  const mode = String(requestedMode).toLowerCase();
  const allowedModes = getAllowedUserModes(user);
  if (allowedModes.includes(mode)) {
    return { valid: true };
  }
  return {
    valid: false,
    message: "Mode switching is only allowed to client mode or your verified role mode.",
  };
};

// SEND OTP
export const sendOtp = async (req, res) => {
  try {
    const { email, type } = req.body;

    if (!email || !type)
      return res.status(400).json({ success: false, message: "Email and type are required" });

    if (!EMAIL_REGEX.test(email))
      return res.status(400).json({ success: false, message: "Invalid email format." });

    if (!["register", "forgotPassword"].includes(type))
      return res.status(400).json({ success: false, message: "Invalid OTP type" });

    const existingUser = await User.findOne({ email });

    if (type === "register" && existingUser) {
      return res.status(400).json({ success: false, message: "Email already registered." });
    }

    if (type === "forgotPassword" && !existingUser) {
      return res.status(404).json({ success: false, message: "User not found." });
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();

    await Otp.deleteMany({ email, type });

    await Otp.create({
      email,
      otp,
      type,
      expiresAt: new Date(Date.now() + 5 * 60 * 1000),
    });

    const emailSent = await sendEmail(email, type, otp);
    if (!emailSent)
      return res.status(500).json({ success: false, message: "Failed to send OTP email" });

    if (process.env.NODE_ENV !== "production") {
      console.log(`OTP sent to ${email} (${type}): ${otp}`);
    }
    res.status(200).json({ success: true, message: "OTP sent successfully" });
  } catch (err) {
    console.error("Send OTP Error:", err);
    res.status(500).json({ success: false, message: "Failed to send OTP" });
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
    const { name, email, password, role, company, phoneNumber, countryCode, panNumber } = req.body;
    if (!name || !email || !password || !role)
      return res.status(400).json({ success: false, message: "All fields required." });

    if (!EMAIL_REGEX.test(email))
      return res.status(400).json({ success: false, message: "Invalid email format." });

    if (!PASSWORD_REGEX.test(password))
      return res.status(400).json({
        success: false,
        message: "Password must be 8+ chars and include uppercase, lowercase, digit, and special char (@$!%*?&)."
      });

    if (phoneNumber && !PHONE_REGEX.test(phoneNumber))
      return res.status(400).json({ success: false, message: "Invalid phone number. Must be 10 digits." });

    const validRoles = ["client", "engineer", "supplier", "contractor"];
    if (!validRoles.includes(role)) {
      return res.status(400).json({ success: false, message: "Invalid role selected." });
    }

    // Role-specific validation
    if (["supplier", "contractor", "engineer"].includes(role) && !req.file) {
      return res.status(400).json({ success: false, message: "Certification photo is required for this role." });
    }

    if (await User.findOne({ email }))
      return res.status(400).json({ success: false, message: "Email already registered." });

    const otpRecord = await Otp.findOne({ email, verified: true });
    if (!otpRecord) return res.status(400).json({ success: false, message: "Verify OTP first." });

    const passwordHash = await bcrypt.hash(password, 10);

    // Set verification status based on role
    // Suppliers, Contractors, and engineers need admin approval
    const isVerifiedInitially = !["supplier", "contractor", "engineer"].includes(role);

    const certificationPhoto = req.file ? `/uploads/${req.file.filename}` : "";

    const user = await User.create({
      name,
      email,
      passwordHash,
      role,
      company: company || "",
      phoneNumber: phoneNumber || "",
      countryCode: countryCode || "",
      verified: isVerifiedInitially,
      certificationPhoto,
      licenseNumber: panNumber || ""
    });

    // If it's a supplier, contractor, or engineer, create a verification entry + notify admins
    if (["supplier", "contractor", "engineer"].includes(role)) {
      await SupplierVerification.create({
        userId: user._id,
        companyName: company || name,
        panNumber: panNumber || "N/A",
        documents: {
          registrationCertUrl: certificationPhoto,
          taxClearanceUrl: "Pending",
        },
        verificationStatus: "Pending"
      });

      // Notify all admin users about the new verification request
      try {
        const admins = await User.find({ role: "admin" }).select("_id");
        if (admins.length > 0) {
          const roleLabel = role.charAt(0).toUpperCase() + role.slice(1);
          await Notification.insertMany(
            admins.map(admin => ({
              userId: admin._id,
              title: `New ${roleLabel} Verification Request 🔔`,
              body: `${name} (${user.email}) has submitted a ${roleLabel} verification request and is awaiting your review.`,
              type: "verification_request",
              senderId: user._id,
              metadata: { applicantRole: role, applicantId: user._id },
            }))
          );
        }
      } catch (notifyErr) {
        // Non-critical — log but don't block registration
        console.error("Admin notification error:", notifyErr.message);
      }
    }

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
        phoneNumber: user.phoneNumber,
        countryCode: user.countryCode,
        profilePicture: user.profilePicture,
        notificationSettings: user.notificationSettings,
        accessibilitySettings: user.accessibilitySettings,
        verified: user.verified,
        licenseNumber: user.licenseNumber,
        certificationPhoto: user.certificationPhoto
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

    if (!EMAIL_REGEX.test(email))
      return res.status(400).json({ success: false, message: "Invalid email format." });

    const user = await User.findOne({ email }).select('+passwordHash');
    if (!user) return res.status(401).json({ success: false, message: "Invalid credentials." });

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) return res.status(401).json({ success: false, message: "Invalid credentials." });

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
        activeMode: user.activeMode || user.role,
        company: user.company,
        phoneNumber: user.phoneNumber,
        countryCode: user.countryCode,
        licenseNumber: user.licenseNumber,
        profilePicture: user.profilePicture,
        notificationSettings: user.notificationSettings,
        accessibilitySettings: user.accessibilitySettings,
        verified: user.verified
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
    if (!user.activeMode) {
      user.activeMode = user.role;
      await user.save();
    }
    res.status(200).json({ success: true, user });
  } catch (err) {
    console.error("GetProfile Error:", err);
    res.status(500).json({ success: false, message: "Failed to fetch profile." });
  }
};

export const switchMode = async (req, res) => {
  try {
    const { mode } = req.body;
    const allowedRoles = ["client", "engineer", "supplier", "contractor", "admin"];

    if (!allowedRoles.includes(mode)) {
      return res.status(400).json({ success: false, message: "Invalid mode." });
    }

    const user = await User.findById(req.user.userId).select("-passwordHash");
    if (!user) return res.status(404).json({ success: false, message: "User not found." });

    const allowedModes = ["client"];
    if (user.role === "admin") allowedModes.push("admin");
    if (user.verified && user.role !== "client" && user.role !== "admin") allowedModes.push(user.role);

    if (!allowedModes.includes(mode)) {
      return res.status(403).json({
        success: false,
        message: "This mode requires admin verification before it can be used.",
      });
    }

    user.activeMode = mode;
    await user.save();

    res.json({ success: true, user });
  } catch (err) {
    console.error("SwitchMode Error:", err);
    res.status(500).json({ success: false, message: "Failed to switch mode." });
  }
};

// UPDATE PROFILE
export const updateProfile = async (req, res) => {
  try {
    const {
      name,
      email,
      company,
      phoneNumber,
      countryCode,
      licenseNumber,
      profilePicture,
      notificationSettings,
      accessibilitySettings,
      mode,
      role,
    } = req.body;
    const user = await User.findById(req.user.userId);

    if (!user) return res.status(404).json({ success: false, message: "User not found." });

    const requestedMode = mode || role;
    const modeValidation = validateModeChange(user, requestedMode);
    if (!modeValidation.valid) {
      return res.status(400).json({ success: false, message: modeValidation.message });
    }

    // Do not allow normal users to change their account role to a different role.
    if (role && role !== user.role) {
      return res.status(400).json({
        success: false,
        message: "Changing account role is not allowed through this endpoint.",
      });
    }

    if (name) user.name = name;
    if (email) {
      const existingUser = await User.findOne({ email, _id: { $ne: user._id } });
      if (existingUser) return res.status(400).json({ success: false, message: "Email already in use." });
      user.email = email;
    }
    if (company !== undefined) user.company = company;
    if (phoneNumber !== undefined) user.phoneNumber = phoneNumber;
    if (countryCode !== undefined) user.countryCode = countryCode;
    if (licenseNumber !== undefined) user.licenseNumber = licenseNumber;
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
        phoneNumber: user.phoneNumber,
        countryCode: user.countryCode,
        licenseNumber: user.licenseNumber,
        profilePicture: user.profilePicture,
        notificationSettings: user.notificationSettings,
        accessibilitySettings: user.accessibilitySettings,
        verified: user.verified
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

    if (!EMAIL_REGEX.test(email))
      return res.status(400).json({ success: false, message: "Invalid email format." });

    if (!PASSWORD_REGEX.test(password))
      return res.status(400).json({
        success: false,
        message: "Password must be 8+ chars with uppercase, lowercase, digit, and special char."
      });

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

