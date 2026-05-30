import mongoose from "mongoose";

const siteSurveySchema = new mongoose.Schema(
  {
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      required: true,
    },
    submittedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    assignedEngineer: { type: mongoose.Schema.Types.ObjectId, ref: "User" },

    // Site physical data
    siteDimensions: {
      length: { type: Number },
      width: { type: Number },
      totalArea: { type: Number }, // sq. ft.
    },
    soilType: {
      type: String,
      enum: ["Sandy", "Clay", "Loamy", "Rocky", "Silty", "Mixed"],
    },
    slopeType: {
      type: String,
      enum: ["Flat", "Gentle", "Moderate", "Steep"],
    },
    roadWidth: { type: Number }, // metres
    waterAvailability: { type: Boolean, default: false },
    electricityAvailability: { type: Boolean, default: false },

    // Report upload
    surveyReportUrl: { type: String },
    surveyReportName: { type: String },
    surveyNotes: { type: String },

    // Approval workflow
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
    },
    approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    approvedAt: { type: Date },
    remarks: { type: String },
  },
  { timestamps: true }
);

siteSurveySchema.index({ projectId: 1 });
siteSurveySchema.index({ status: 1 });

export default mongoose.model("SiteSurvey", siteSurveySchema);
