import mongoose from "mongoose";

const labourRateSchema = new mongoose.Schema(
  {
    category: {
      type: String,
      enum: ["Skilled", "Semi-Skilled", "Unskilled"],
      required: true,
      unique: true,
    },
    ratePerDay: {
      type: Number,
      required: true, // Configured in local currency (e.g., NPR)
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

labourRateSchema.index({ isActive: 1 });

export const LabourRate = mongoose.model("LabourRate", labourRateSchema);

const taskLabourSchema = new mongoose.Schema(
  {
    taskId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Task",
      required: true,
    },
    category: {
      type: String,
      enum: ["Skilled", "Semi-Skilled", "Unskilled"],
      required: true,
    },
    workersNeeded: {
      type: Number,
      required: true,
    },
    estimatedDays: {
      type: Number,
      required: true,
    },
    totalLabourCost: {
      type: Number,
      required: true, // Calculated: workersNeeded * estimatedDays * ratePerDay
    },
  },
  { timestamps: true }
);

export const TaskLabour = mongoose.model("TaskLabour", taskLabourSchema);
