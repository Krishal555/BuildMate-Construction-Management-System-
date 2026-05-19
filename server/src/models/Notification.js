import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  title: { type: String, required: true },
  body: { type: String, required: true },
  type: {
    type: String,
    enum: [
      "info", "success", "warning", "error",
      "request", "task", "financial",
      "verification_request", "verification_success", "verification_failure"
    ],
    default: "info"
  },
  event: { type: String, default: "GENERAL" },
  projectId: { type: mongoose.Schema.Types.ObjectId, ref: "Project" },
  senderId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
  read: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now }
});

notificationSchema.index({ userId: 1, read: 1 });
notificationSchema.index({ createdAt: -1 });
notificationSchema.index({ projectId: 1 });

export default mongoose.model("Notification", notificationSchema);
