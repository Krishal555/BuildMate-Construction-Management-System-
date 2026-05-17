import mongoose from "mongoose";

const materialSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: false,  // Optional for global (admin-created) materials
    index: true
  },
  projectId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Project",
    required: false,  // Optional for global (admin-created) materials
    index: true
  },
  // If true, this material was created by admin as a platform-level catalog entry.
  // Suppliers browse these and add their own prices via SupplierCatalog.
  isGlobal: { type: Boolean, default: false, index: true },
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
