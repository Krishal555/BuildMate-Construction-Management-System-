import mongoose from "mongoose";

const permissionSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    displayName: {
      type: String,
      required: true,
    },
    description: String,
    module: {
      type: String,
      enum: [
        "users",
        "roles",
        "companies",
        "vendors",
        "inventory",
        "procurement",
        "financial",
        "audit_logs",
        "notifications",
        "settings",
        "dashboard",
      ],
      required: true,
    },
    action: {
      type: String,
      enum: ["create", "read", "update", "delete", "execute"],
      required: true,
    },
  },
  { timestamps: true }
);

export default mongoose.model("Permission", permissionSchema);
