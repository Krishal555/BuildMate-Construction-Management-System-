import mongoose from "mongoose";

const tenantSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
    },
    email: {
      type: String,
      required: true,
      lowercase: true,
    },
    phone: String,
    address: String,
    city: String,
    country: String,
    industry: String,
    registrationNumber: String,
    taxId: String,
    logo: String,
    website: String,
    subscription: {
      plan: {
        type: String,
        enum: ["starter", "professional", "enterprise"],
        default: "starter",
      },
      status: {
        type: String,
        enum: ["active", "inactive", "suspended", "expired"],
        default: "active",
      },
      startDate: Date,
      endDate: Date,
      autoRenewal: {
        type: Boolean,
        default: true,
      },
      amount: Number,
    },
    userLimit: {
      type: Number,
      default: 10,
    },
    projectLimit: {
      type: Number,
      default: 5,
    },
    storageQuota: {
      type: Number,
      default: 5368709120, // 5GB
    },
    storageUsed: {
      type: Number,
      default: 0,
    },
    admin: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    users: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    status: {
      type: String,
      enum: ["active", "inactive", "suspended"],
      default: "active",
    },
    isSuspended: {
      type: Boolean,
      default: false,
    },
    suspensionReason: String,
    suspensionDate: Date,
    contactPerson: String,
    bankAccount: String,
    bankName: String,
    features: [String], // List of enabled features
  },
  { timestamps: true }
);

tenantSchema.index({ status: 1 });
tenantSchema.index({ email: 1 });
tenantSchema.index({ "subscription.plan": 1 });

export default mongoose.model("Tenant", tenantSchema);
