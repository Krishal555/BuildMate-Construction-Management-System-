import mongoose from "mongoose";

const completionCertificateSchema = new mongoose.Schema(
  {
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      required: true,
    },
    // Certificate identity
    certificateNumber: { type: String, unique: true, sparse: true }, // BM-{YEAR}-{seq}
    completionStatus: {
      type: String,
      enum: ["draft", "submitted", "issued"],
      default: "draft",
    },

    // Uploaded documents
    asBuiltDrawingUrl: { type: String },
    asBuiltDrawingName: { type: String },
    finalPhotos: [
      {
        url: { type: String },
        name: { type: String },
      },
    ],

    // Engineer sign-off (engineer role)
    engineerSignOff: { type: Boolean, default: false },
    engineerSignOffBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    engineerSignOffDate: { type: Date },

    // Admin issuance
    issuedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    issuedAt: { type: Date },

    notes: { type: String },
  },
  { timestamps: true }
);

completionCertificateSchema.index({ projectId: 1 });
completionCertificateSchema.index({ completionStatus: 1 });

export default mongoose.model("CompletionCertificate", completionCertificateSchema);
