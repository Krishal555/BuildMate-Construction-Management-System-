import mongoose from "mongoose";

const riskSchema = new mongoose.Schema(
  {
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      required: true,
    },
    name: {
      type: String,
      required: true,
    },
    category: {
      type: String,
      enum: ["Financial", "Operational", "Environmental", "Safety"],
      required: true,
    },
    probability: {
      type: Number,
      min: 1, // Rare
      max: 5, // Almost Certain
      required: true,
    },
    impact: {
      type: Number,
      min: 1, // Negligible
      max: 5, // Catastrophic
      required: true,
    },
    score: {
      type: Number, // Pre-calculated: probability * impact
    },
    mitigationStrategy: {
      type: String,
    },
    status: {
      type: String,
      enum: ["Open", "Mitigated", "Closed"],
      default: "Open",
    },
  },
  { timestamps: true }
);

// Mongoose Pre-save hook to calculate the risk score matrix automatically
riskSchema.pre("save", function (next) {
  this.score = this.probability * this.impact;
  next();
});

export default mongoose.model("Risk", riskSchema);
