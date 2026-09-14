import mongoose from "mongoose";

const documentSchema = new mongoose.Schema({
  projectId: { type: mongoose.Schema.Types.ObjectId, ref: "Project" },
  uploaderId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  name: { type: String, required: true },
  type: {
    type: String,
    enum: ['Drawings', 'BOQ', 'Bills', 'Reports', 'Permits', 'Contracts', 'Other'],
    default: 'Other'
  },
  sizeBytes: { type: Number, required: true },
  fileUrl: { type: String, required: true },
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'pending'
  },
  approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  approvedAt: { type: Date, default: null },
  rejectionReason: { type: String, default: null },
}, { timestamps: true });

documentSchema.index({ projectId: 1 });
documentSchema.index({ uploaderId: 1 });
documentSchema.index({ status: 1 });

export default mongoose.model("Document", documentSchema);
