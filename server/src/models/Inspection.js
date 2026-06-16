import mongoose from "mongoose";

export const INSPECTION_STAGES = ["Foundation", "Plinth", "Roof", "Final"];

const inspectionSchema = new mongoose.Schema(
  {
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      required: true,
    },
    inspectedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },

    stage: {
      type: String,
      enum: INSPECTION_STAGES,
      required: true,
    },
    stageOrder: { type: Number }, // 1–4, set automatically

    inspectionDate: { type: Date },
    report: { type: String }, // written findings
    images: [{ type: String }], // file URLs

    status: {
      type: String,
      enum: ["pending", "passed", "failed"],
      default: "pending",
    },
    approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    approvedAt: { type: Date },
    remarks: { type: String },
  },
  { timestamps: true }
);

// Auto-set stageOrder from stage name
inspectionSchema.pre("save", function (next) {
  this.stageOrder = INSPECTION_STAGES.indexOf(this.stage) + 1;
  next();
});

inspectionSchema.index({ projectId: 1 });
inspectionSchema.index({ stage: 1 });
inspectionSchema.index({ status: 1 });

export default mongoose.model("Inspection", inspectionSchema);
