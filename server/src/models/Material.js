import mongoose from "mongoose";

const materialSchema = new mongoose.Schema({
  code: { type: String },
  name: { type: String, required: true },
  unit: { type: String },
  quantity: { type: Number, default: 0 },
  supplierName: { type: String, default: "N/A" },
});

export default mongoose.model("Material", materialSchema);
