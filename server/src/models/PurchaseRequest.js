import mongoose from "mongoose";

const purchaseRequestSchema = new mongoose.Schema({
  projectId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Project",
    required: true
  },
  requesterId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },
  supplierId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },
  material: {
    type: String,
    required: true
  },
  materialId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Material"
  },
  quantity: {
    type: String,
    required: true
  },
  // Workflow status: REQUESTED → ACCEPTED/REJECTED → PAID
  status: {
    type: String,
    enum: ["Requested", "Accepted", "Rejected", "Paid", "PENDING", "APPROVED", "REJECTED", "PAYMENT_PENDING", "PAYMENT_APPROVED", "PAYMENT_REJECTED", "PAID"],
    default: "PENDING"
  },
  paymentStatus: {
    type: String,
    enum: ["Unpaid", "Paid", "Pending Verification"],
    default: "Unpaid"
  },
  paymentMethod: {
    type: String,
    enum: ["Khalti", "Cash", "None"],
    default: "None"
  },
  khaltiPidx: {
    type: String
  },
  totalAmount: {
    type: Number,
    min: [0, "Amount cannot be negative"]
  },
  // Supplier fields
  supplierResponse: {
    type: String,
    enum: [null, "Accepted", "Rejected"],
    default: null
  },
  supplierResponseAt: {
    type: Date
  },
  rejectionReason: {
    type: String,
    maxlength: [500, "Rejection reason cannot exceed 500 characters"]
  },
  // Payment transaction reference
  paymentTransactionId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "PaymentTransaction"
  },
  // Invoice reference
  invoiceId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Invoice"
  },
  // Feedback after completion
  feedback: {
    type: String,
    maxlength: [1000, "Feedback cannot exceed 1000 characters"]
  },
  rating: {
    type: Number,
    min: 1,
    max: 5
  },
  // Read status
  isRead: {
    type: Boolean,
    default: false
  },
  // Status history for audit trail
  statusHistory: [{
    status: {
      type: String,
      required: true
    },
    previousStatus: String,
    changedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User"
    },
    changedAt: {
      type: Date,
      default: Date.now
    },
    reason: String,
    notes: String
  }],
  createdAt: {
    type: Date,
    default: Date.now
  },
  acceptedAt: {
    type: Date
  },
  paidAt: {
    type: Date
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for performance
purchaseRequestSchema.index({ projectId: 1, status: 1 });
purchaseRequestSchema.index({ requesterId: 1, createdAt: -1 });
purchaseRequestSchema.index({ supplierId: 1, status: 1 });
purchaseRequestSchema.index({ status: 1, paymentStatus: 1 });
purchaseRequestSchema.index({ createdAt: -1 });

// Pre-save hook to update status history
purchaseRequestSchema.pre("save", async function (next) {
  if (this.isModified("status")) {
    let prevStatus = null;
    try {
      const doc = await this.constructor.findById(this._id).select("status").lean();
      prevStatus = doc?.status || null;
    } catch { /* not found - new document */ }

    if (!Array.isArray(this.statusHistory)) this.statusHistory = [];
    this.statusHistory.push({
      status: this.status,
      previousStatus: prevStatus,
      changedBy: this.modifiedBy || null,
      reason: this.statusChangeReason || null,
      notes: this.statusChangeNotes || null
    });

    // Set timestamps for specific statuses
    if ((this.status === "Accepted" || this.status === "APPROVED") && !this.acceptedAt) {
      this.acceptedAt = new Date();
    }
    if ((this.status === "Paid" || this.status === "PAID") && !this.paidAt) {
      this.paidAt = new Date();
    }
  }
  next();
});

// Virtual for workflow completion
purchaseRequestSchema.virtual("isCompleted").get(function () {
  return (this.status === "Paid" || this.status === "PAID") && this.paymentStatus === "Paid";
});

// Virtual for pending supplier action
purchaseRequestSchema.virtual("isPendingSupplierAction").get(function () {
  return this.status === "Requested" || this.status === "PENDING";
});

// Method to add status change entry
purchaseRequestSchema.methods.addStatusChange = async function (newStatus, changedBy, reason = "", notes = "") {
  const previousStatus = this.status;
  this.status = newStatus;
  this.modifiedBy = changedBy;
  this.statusChangeReason = reason;
  this.statusChangeNotes = notes;

  if (newStatus === "Accepted" || newStatus === "APPROVED") {
    this.supplierResponse = "Accepted";
    this.supplierResponseAt = new Date();
    this.acceptedAt = new Date();
  } else if (newStatus === "Rejected" || newStatus === "REJECTED") {
    this.supplierResponse = "Rejected";
    this.supplierResponseAt = new Date();
    this.rejectionReason = reason;
  } else if (newStatus === "Paid" || newStatus === "PAID") {
    this.paidAt = new Date();
  }

  await this.save();
  return this;
};

export default mongoose.model("PurchaseRequest", purchaseRequestSchema);