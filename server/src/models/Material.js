import mongoose from "mongoose";

const materialSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
    index: true // improves query performance for user-specific materials
  },
  projectId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Project",
    required: true,
    index: true
  },
  code: { type: String, trim: true, default: "" },
  name: { type: String, required: [true, "Material name is required"], trim: true },
  unit: { type: String, trim: true, default: "unit" },
  allocated: { type: Number, default: 0 },
  used: { type: Number, default: 0 },
  rate: { type: Number, default: 0 },
  category: { type: String, default: "Structural" },
  color: { type: String, default: "#f97316" },
  supplierName: { type: String, default: "N/A", trim: true },
}, { timestamps: true });

export default mongoose.model("Material", materialSchema);
