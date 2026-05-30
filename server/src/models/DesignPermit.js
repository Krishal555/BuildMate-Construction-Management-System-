import mongoose from "mongoose";

const planSchema = new mongoose.Schema(
  {
    planType: {
      type: String,
      enum: ["Architectural", "Structural", "Electrical", "Plumbing"],
      required: true,
    },
    fileUrl: { type: String, required: true },
    fileName: { type: String },
    version: { type: String, default: "1.0" },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    uploadedAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const designPermitSchema = new mongoose.Schema(
  {
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      required: true,
    },
    submittedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    plans: [planSchema],

    // Permit tracking
    permitNumber: { type: String, unique: true, sparse: true }, // auto-generated: BM-PERMIT-YYYY-NNN
    permitStatus: {
      type: String,
      enum: ["draft", "submitted", "approved", "rejected"],
      default: "draft",
    },
    submittedAt: { type: Date },

    // Review
    approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    approvedAt: { type: Date },
    rejectionReason: { type: String },
    remarks: { type: String },
  },
  { timestamps: true }
);

designPermitSchema.index({ projectId: 1 });
designPermitSchema.index({ permitStatus: 1 });

export default mongoose.model("DesignPermit", designPermitSchema);
