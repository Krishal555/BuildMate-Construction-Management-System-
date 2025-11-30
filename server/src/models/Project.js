import mongoose from "mongoose";

const projectSchema = new mongoose.Schema({
  title: { type: String, required: true },
  status: {
    type: String,
    enum: ["Planned", "Ongoing", "Completed", "On Hold"],
    default: "Planned",
  },
  description: { type: String },
  location: { type: String },
  projectType: { type: String },
  clientName: { type: String },
  projectManager: { type: String },
  province: { type: String },
  district: { type: String },
  municipality: { type: String },
  totalArea: { type: Number },
  materialCost: { type: Number },
  laborCost: { type: Number },
  equipmentCost: { type: Number },
  legalFees: { type: Number },
  totalCost: { type: Number },
  startDate: { type: Date },
  endDate: { type: Date },
  createdAt: { type: Date, default: Date.now },
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User" }, // Optional: track ownership
});

export default mongoose.model("Project", projectSchema);
