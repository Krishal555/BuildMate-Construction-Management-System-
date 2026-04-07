import mongoose from "mongoose";

const costEstimateSchema = new mongoose.Schema(
  {
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      required: true,
    },
    materialCostSummary: {
      type: Number,
      default: 0,
    },
    materialCosts: [{
      item: String,
      quantity: Number,
      unitPrice: Number,
      total: Number
    }],
    labourAllocations: [{
      category: String,
      ratePerDay: Number,
      workers: Number,
      days: Number,
      total: Number
    }],
    labourCostSummary: {
      type: Number,
      default: 0,
    },
    equipmentCostSummary: {
      type: Number,
      default: 0,
    },
    contingencyPercentage: {
      type: Number,
      default: 5, // E.g., 5-10% buffer
    },
    grandTotal: {
      type: Number,
      required: true,
    },
    status: {
      type: String,
      enum: ["Draft", "Finalized"],
      default: "Draft",
    },
    estimatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  },
  { timestamps: true }
);

export default mongoose.model("CostEstimate", costEstimateSchema);
