import mongoose from "mongoose";

mongoose.set("strictPopulate", false);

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
    // TODO: Deprecate and remove after completing full migration to collaborators array
    clients: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],

    // TODO: Deprecate and remove after completing full migration to collaborators array
    engineers: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],

    // TODO: Deprecate and remove after completing full migration to collaborators array
    assignedContractors: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true, // Contractors are now mandatory for project management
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

    // ───────────────────────
    // NEW COLLABORATION & RBAC FIELDS
    // ───────────────────────
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
      default: function () {
        return this.user;
      },
    },

    collaborators: {
      type: [
        {
          user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
          },
          role: {
            type: String,
            enum: ["engineer", "contractor", "client"],
            required: true,
          },
          joinedAt: {
            type: Date,
            default: Date.now,
          },
          invitedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
          },
        },
      ],
      validate: {
        validator: function (v) {
          if (!v) return true;
          // Get owner id to check against
          const ownerId = (this.owner || this.user)?.toString();
          
          const userIds = [];
          for (const c of v) {
            if (!c || !c.user) continue;
            const cidStr = c.user.toString();
            
            // Prevent owner self-duplication inside collaborators
            if (ownerId && cidStr === ownerId) {
              return false;
            }
            userIds.push(cidStr);
          }
          // Prevent duplicates among collaborators
          return userIds.length === new Set(userIds).size;
        },
        message: "Collaborator list must not contain duplicate users or the project owner.",
      },
    },

    pendingInvitations: {
      type: [
        {
          user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
          },
          role: {
            type: String,
            enum: ["engineer", "contractor", "client"],
            required: true,
          },
          invitedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
          },
          status: {
            type: String,
            enum: ["Pending", "Accepted", "Rejected"],
            default: "Pending",
          },
          createdAt: {
            type: Date,
            default: Date.now,
          },
        },
      ],
      validate: {
        validator: function (v) {
          if (!v) return true;
          // Get owner id to check against
          const ownerId = (this.owner || this.user)?.toString();
          
          const userIds = [];
          for (const c of v) {
            if (!c || !c.user) continue;
            const cidStr = c.user.toString();
            
            // Prevent owner self-duplication inside pending invitations
            if (ownerId && cidStr === ownerId) {
              return false;
            }
            userIds.push(cidStr);
          }
          // Prevent duplicates among pending invitations
          return userIds.length === new Set(userIds).size;
        },
        message: "Pending invitations must not contain duplicate users or the project owner.",
      },
    },
  },
  { timestamps: true }
);

// Optimize performance with indexes
projectSchema.index({ owner: 1 });
projectSchema.index({ user: 1 });
projectSchema.index({ createdAt: -1 });
projectSchema.index({ "collaborators.user": 1 });
projectSchema.index({ "pendingInvitations.user": 1 });

export default mongoose.model("Project", projectSchema);
