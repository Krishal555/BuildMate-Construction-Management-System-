import mongoose from "mongoose";

const supplierVerificationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    companyName: {
      type: String,
      required: true,
    },
    panNumber: {
      type: String,
      required: true,
    },
    documents: {
      registrationCertUrl: { type: String, required: true }, // URL path to stored document
      taxClearanceUrl: { type: String, required: false }, // Optional for Engineers
      otherDocsUrl: { type: String },
    },
    verificationStatus: {
      type: String,
      enum: ["Pending", "Verified", "Rejected", "Re-upload"],
      default: "Pending",
    },
    adminRemarks: {
      type: String,
    },
    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    resolvedAt: {
      type: Date, // Timestamp when approved or rejected
    },
  },
  { timestamps: true }
);

export default mongoose.model("SupplierVerification", supplierVerificationSchema);
