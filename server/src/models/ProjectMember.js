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
        values: ["client", "engineer", "supplier", "contractor", "project_manager", "admin"],
        message: "Invalid project role specified"
      }
    },
    status: {
      type: String,
      enum: {
        values: ["Pending", "Accepted", "Rejected"],
        message: "Invalid status specified"
      },
      default: "Pending"
    }
  },
  {
    timestamps: true
  }
);

// Optimize queries with a compound index for unique memberships
projectMemberSchema.index({ userId: 1, projectId: 1 }, { unique: true });

export default mongoose.model("ProjectMember", projectMemberSchema);
