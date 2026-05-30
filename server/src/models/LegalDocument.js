import mongoose from "mongoose";

const NEPAL_DOC_TYPES = [
  "Lalpurja",
  "Napi Naksa",
  "Ghar Bato Sifaris",
  "Land Tax Receipt",
  "Citizenship Copy",
  "Road Access",
  "Soil Test",
];

const legalDocItemSchema = new mongoose.Schema(
  {
    docType: {
      type: String,
      enum: NEPAL_DOC_TYPES,
      required: true,
    },
    fileUrl: { type: String, required: true },
    fileName: { type: String },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
    },
    remarks: { type: String },
    uploadedAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const legalDocumentSchema = new mongoose.Schema(
  {
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      required: true,
    },
    submittedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    documents: [legalDocItemSchema],
    overallStatus: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
    },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    reviewedAt: { type: Date },
    remarks: { type: String },
  },
  { timestamps: true }
);

legalDocumentSchema.index({ projectId: 1 });

export const REQUIRED_DOC_TYPES = ["Lalpurja", "Napi Naksa", "Land Tax Receipt", "Citizenship Copy"];

export default mongoose.model("LegalDocument", legalDocumentSchema);
