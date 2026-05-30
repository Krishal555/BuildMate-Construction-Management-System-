import mongoose from "mongoose";

const projectEstimateSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  projectId: { type: mongoose.Schema.Types.ObjectId, ref: "Project" }, // Optional map to project
  title: { type: String, required: true, default: 'New Estimate' },
  
  // Inputs from SmartCostEstimator
  inputs: {
    landAreaSqFt: Number,
    floors: Number,
    regionId: String,
    materialQualityId: String,
    buildingUseId: String,
    coveredAreaPercent: Number
  },

  // Calculated Results
  areas: {
    totalBuiltUpSqFt: Number,
    groundCoverageSqFt: Number,
  },
  costs: {
    structure: Number,
    finishing: Number,
    services: Number,
    labour: Number,
    overhead: Number,
    contingency: Number,
    profit: Number,
    subtotal: Number,
    vat: Number,
    grandTotal: Number,
  },
  costPerSqFt: Number,
  
  // Store the BOQ snapshot JSON stringified
  boqSnapshot: { type: String }, // Storing JSON string for complex nested structs
  
  // Timeline Data snapshot
  timelineSnapshot: { type: String }, // Storing JSON string
  
}, { timestamps: true });

projectEstimateSchema.index({ userId: 1, createdAt: -1 });
projectEstimateSchema.index({ projectId: 1 });

export default mongoose.model("ProjectEstimate", projectEstimateSchema);
