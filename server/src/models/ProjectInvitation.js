import mongoose from "mongoose";

const projectInvitationSchema = new mongoose.Schema(
  {
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      required: true,
    },
    email: { type: String, lowercase: true, trim: true },
    role: {
      type: String,
      enum: ["client", "project_manager", "engineer", "contractor"],
      required: true,
    },
    invitationCode: { type: String, required: true },
    invitationToken: {
      type: String,
      default: () => Math.random().toString(36).substring(2) + Date.now().toString(36)
    },
    status: {
      type: String,
      enum: ["Pending", "Accepted", "Rejected", "Expired"],
      default: "Pending",
    },
    expiresAt: {
      type: Date,
      default: () => new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
    },
    isRead: { type: Boolean, default: false }
  },
  { timestamps: true }
);

export default mongoose.model("ProjectInvitation", projectInvitationSchema);
