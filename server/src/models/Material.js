import mongoose from "mongoose";

const materialSchema = new mongoose.Schema({
  code: String,
  name: { type: String, required: true },
  unit: String
});

export default mongoose.model("Material", materialSchema);
