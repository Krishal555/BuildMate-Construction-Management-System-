import mongoose from "mongoose";

const materialSchema = new mongoose.Schema({
  userId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: "User", 
    required: true, 
    index: true // improves query performance for user-specific materials
  },
  code: { type: String, trim: true, default: "" },
  name: { type: String, required: [true, "Material name is required"], trim: true },
  unit: { type: String, trim: true, default: "unit" },
  quantity: { type: Number, default: 0, min: [0, "Quantity cannot be negative"] },
  supplierName: { type: String, default: "N/A", trim: true },
}, { timestamps: true });

export default mongoose.model("Material", materialSchema);
