import mongoose from "mongoose";

/**
 * Embedded material schema (per project)
 * Keeps historical data even if material price changes later
 */
const projectMaterialSchema = new mongoose.Schema(
  {
    material: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Material",
      required: true,
    },

    name: { type: String, required: true },

    supplier: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    supplierName: { type: String, required: true },
    supplierLocation: { type: String },

    unit: { type: String, default: "unit" },

    unitPrice: { type: Number, required: true },

    quantity: {
      type: Number,
      required: true,
      min: 1,
    },

    totalCost: {
      type: Number,
      required: true,
    },
    purchaseRequestId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "PurchaseRequest",
    },
    status: { type: String, default: "Approved" },
    paymentStatus: { type: String, default: "Paid" },
    purchasedAt: { type: Date, default: Date.now },
    notes: { type: String },
  },
  { _id: false }
);

const projectSchema = new mongoose.Schema(
  {
    // ───────────────────────
    // BASIC PROJECT INFO
    // ───────────────────────
    title: { type: String, required: true },
    budget: { type: Number, default: 0 },

    status: {
      type: String,
      enum: ["Planned", "In Progress", "Completed", "On Hold"],
      default: "Planned",
    },

    description: { type: String },
    projectType: { type: String },

    // ───────────────────────
    // LOCATION (Nepal Context)
    // ───────────────────────
    location: { type: String },
    latitude: { type: Number },
    longitude: { type: Number },
    province: { type: String },
    district: { type: String },
    municipality: { type: String },

    // ───────────────────────
    // STAKEHOLDERS
    // ───────────────────────
    clients: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    projectManager: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    engineers: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],

    labour: [
      {
        category: {
          type: String,
          enum: ["Skilled", "Semi-Skilled", "Unskilled"],
          required: true,
        },
        workersNeeded: { type: Number, default: 1 },
        estimatedDays: { type: Number, default: 1 },
      },
    ],
    // ───────────────────────
    startDate: { type: Date },
    endDate: { type: Date },

    // ───────────────────────
    // COST BREAKDOWN
    // ───────────────────────
    materialCost: { type: Number, default: 0 },
    laborCost: { type: Number, default: 0 },
    equipmentCost: { type: Number, default: 0 },
    legalFees: { type: Number, default: 0 },

    totalCost: { type: Number, default: 0 },

    // ───────────────────────
    // MATERIALS / RESOURCES
    // ───────────────────────
    materials: [projectMaterialSchema],

    // ───────────────────────
    // BLUEPRINTS & PLANS
    // ───────────────────────
    blueprints: [
      {
        title: { type: String, required: true },
        docType: { 
          type: String, 
          enum: ["Blueprint", "Architectural", "Structural", "Electrical", "Plumbing", "Contract", "Permit", "Site Report", "Gallery", "Other"],
          default: "Blueprint"
        },
        description: { type: String },
        file: { type: String, required: true }, // Base64 or URL
        version: { type: String, default: "1.0" },
        uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        createdAt: { type: Date, default: Date.now },
      },
    ],

    // ───────────────────────
    // CONSTRUCTION LIFECYCLE (Nepal End-to-End Workflow)
    // ───────────────────────
    lifecyclePhase: {
      type: String,
      enum: [
        "legal_verification",
        "site_survey",
        "design_permit",
        "boq_estimation",
        "construction",
        "inspection",
        "completed",
      ],
      default: "legal_verification",
    },
    phaseStatuses: {
      legal_verification: {
        type: String,
        enum: ["pending", "approved", "rejected"],
        default: "pending",
      },
      site_survey: {
        type: String,
        enum: ["pending", "approved", "rejected"],
        default: "pending",
      },
      design_permit: {
        type: String,
        enum: ["pending", "approved", "rejected"],
        default: "pending",
      },
      boq_estimation: {
        type: String,
        enum: ["pending", "approved", "rejected"],
        default: "pending",
      },
      construction: {
        type: String,
        enum: ["pending", "approved", "rejected"],
        default: "pending",
      },
      inspection: {
        type: String,
        enum: ["pending", "approved", "rejected"],
        default: "pending",
      },
    },

    // ───────────────────────
    // OWNERSHIP & META
    // ───────────────────────
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  { timestamps: true }
);

export default mongoose.model("Project", projectSchema);
