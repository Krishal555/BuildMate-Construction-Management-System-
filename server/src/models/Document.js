import mongoose from "mongoose";

const documentSchema = new mongoose.Schema({
  projectId: { type: mongoose.Schema.Types.ObjectId, ref: "Project" }, // Optional initially
  uploaderId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  name: { type: String, required: true },
  type: { type: String, enum: ['Drawings', 'BOQ', 'Bills', 'Reports', 'Permits', 'Contracts', 'Other'], default: 'Other' },
  sizeBytes: { type: Number, required: true },
  fileUrl: { type: String, required: true }, // URL to local upload or S3
  status: { type: String, enum: ['approved', 'pending', 'review'], default: 'pending' },
}, { timestamps: true });

documentSchema.index({ projectId: 1 });
documentSchema.index({ uploaderId: 1 });
documentSchema.index({ type: 1 });

export default mongoose.model("Document", documentSchema);
