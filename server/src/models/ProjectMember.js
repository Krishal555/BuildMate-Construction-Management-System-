import mongoose from "mongoose";

const projectMemberSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "User ID is required"]
    },
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      required: [true, "Project ID is required"]
    },
    roleInProject: {
      type: String,
      required: [true, "Role in project is required"],
      enum: {
        values: ["client", "engineer", "supplier", "contractor", "admin"],
        message: "Invalid project role specified"
      }
    },
    status: {
      type: String,
      enum: {
        values: ["Pending", "Accepted", "Rejected", "removed", "expired", "cancelled"],
        message: "Invalid status specified"
      },
      default: "Pending"
    },
    invitedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User"
    },
    invitedAt: {
      type: Date,
      default: Date.now
    },
    removedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User"
    },
    removedAt: {
      type: Date
    }
  },
  {
    timestamps: true
  }
);

// Optimize queries with compound indexes
projectMemberSchema.index({ userId: 1, projectId: 1 }, { unique: true });
projectMemberSchema.index({ userId: 1, status: 1 });
projectMemberSchema.index({ projectId: 1, status: 1 });

export default mongoose.model("ProjectMember", projectMemberSchema);
