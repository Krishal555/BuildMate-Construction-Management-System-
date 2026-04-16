import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
  role: {
    type: String,
    enum: ["client", "project_manager", "engineer", "supplier", "contractor", "admin"],
    default: "client",
  },
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  phone: String,
  countryCode: String,
  phoneNumber: String, // Full phone number
  passwordHash: { type: String, required: true },
  company: String,
  address: String,
  profilePicture: { type: String, default: "" },
  verified: { type: Boolean, default: false }, // Default to false, logic in controller will set true for clients/managers
  certificationPhoto: String, // URL for certification photo
  licenseNumber: String,     // License/PAN number for verification
  notificationSettings: {
    emailAlerts: { type: Boolean, default: true },
    orderUpdates: { type: Boolean, default: true },
    securityAlerts: { type: Boolean, default: true },
    marketing: { type: Boolean, default: false },
  },
  accessibilitySettings: {
    darkMode: { type: Boolean, default: true },
    highContrast: { type: Boolean, default: false },
    fontSize: { type: String, default: "medium" },
    animations: { type: Boolean, default: true },
  },
  createdAt: { type: Date, default: Date.now },
});

export default mongoose.model("User", userSchema);
