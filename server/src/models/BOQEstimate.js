import mongoose from "mongoose";

const boqItemSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    unit: { type: String, required: true }, // e.g. "m³", "bags", "sqft", "nos"
    quantity: { type: Number, required: true, min: 0, default: 0 },
    rate: { type: Number, required: true, min: 0, default: 0 }, // NPR per unit
    total: { type: Number, default: 0 }, // server-computed: qty * rate
    category: {
      type: String,
      enum: ["Civil", "Finishing", "Electrical", "Plumbing", "Labour", "Equipment", "Other"],
      default: "Civil",
    },
    notes: { type: String },
  },
  { _id: true }
);

const boqEstimateSchema = new mongoose.Schema(
  {
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      required: true,
    },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    title: { type: String, default: "Project BOQ" },
    items: [boqItemSchema],
    grandTotal: { type: Number, default: 0 }, // server-computed sum of all item.total
    estimatedBudget: { type: Number, default: 0 }, // pulled from project.budget
    actualCost: { type: Number, default: 0 }, // tracked from purchase requests
    variance: { type: Number, default: 0 }, // estimatedBudget - grandTotal

    status: {
      type: String,
      enum: ["draft", "finalized", "approved"],
      default: "draft",
    },
    approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    approvedAt: { type: Date },
    notes: { type: String },
  },
  { timestamps: true }
);

boqEstimateSchema.index({ projectId: 1 });
boqEstimateSchema.index({ status: 1 });

// Pre-save: recompute all item totals and grandTotal
boqEstimateSchema.pre("save", function (next) {
  let grand = 0;
  this.items.forEach((item) => {
    const qty = Number(item.quantity) || 0;
    const rt = Number(item.rate) || 0;
    item.total = parseFloat((qty * rt).toFixed(2));
    grand += item.total;
  });
  this.grandTotal = parseFloat(grand.toFixed(2));
  this.variance = parseFloat(((Number(this.estimatedBudget) || 0) - this.grandTotal).toFixed(2));
  next();
});

export default mongoose.model("BOQEstimate", boqEstimateSchema);
