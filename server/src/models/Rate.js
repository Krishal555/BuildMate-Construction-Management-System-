import mongoose from "mongoose";

const rateSchema = new mongoose.Schema({
  key: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  unit: { type: String, required: true },
  rate: { type: Number, required: true },
  category: { type: String, enum: ['material', 'labour', 'equipment'], required: true },
  lastUpdated: { type: String },
  trend: { type: String, enum: ['up', 'down', 'stable'], default: 'stable' }
}, { timestamps: true });

export default mongoose.model("Rate", rateSchema);
