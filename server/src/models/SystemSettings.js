import mongoose from "mongoose";

const systemSettingsSchema = new mongoose.Schema(
  {
    companyName: {
      type: String,
      default: "BuildMate",
    },
    companyEmail: String,
    companyPhone: String,
    companyLogo: String,
    companyAddress: String,
    platformDescription: String,
    currency: {
      type: String,
      default: "NPR",
    },
    timezone: {
      type: String,
      default: "Asia/Kathmandu",
    },
    smtpHost: String,
    smtpPort: Number,
    smtpUsername: String,
    smtpPassword: String,
    smtpFromEmail: String,
    smtpFromName: String,
    maintenanceMode: {
      type: Boolean,
      default: false,
    },
    maintenanceMessage: String,
    maxUploadSize: {
      type: Number,
      default: 10485760, // 10MB
    },
    lowStockThreshold: {
      type: Number,
      default: 50,
    },
    apiRateLimit: {
      type: Number,
      default: 100,
    },
    sessionTimeout: {
      type: Number,
      default: 3600, // 1 hour
    },
    passwordPolicy: {
      minLength: {
        type: Number,
        default: 8,
      },
      requireNumbers: {
        type: Boolean,
        default: true,
      },
      requireSpecialChars: {
        type: Boolean,
        default: true,
      },
      requireUppercase: {
        type: Boolean,
        default: true,
      },
      expiryDays: {
        type: Number,
        default: 90,
      },
    },
    twoFactorAuthRequired: {
      type: Boolean,
      default: false,
    },
    allowRegistration: {
      type: Boolean,
      default: true,
    },
    approvalRequiredForNewUsers: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

export default mongoose.model("SystemSettings", systemSettingsSchema);
