import mongoose from "mongoose";

const invoiceSchema = new mongoose.Schema({
  requestId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "PurchaseRequest",
    required: true
  },
  projectId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Project",
    required: true
  },
  supplierId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },
  requesterId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },
  invoiceNumber: {
    type: String,
    unique: true,
    required: true,
    sparse: true
  },
  material: {
    type: String,
    required: true
  },
  quantity: {
    type: String,
    required: true
  },
  unitPrice: {
    type: Number,
    default: 0
  },
  totalAmount: {
    type: Number,
    required: true,
    min: [0, "Amount cannot be negative"]
  },
  taxAmount: {
    type: Number,
    default: 0
  },
  discountAmount: {
    type: Number,
    default: 0
  },
  netAmount: {
    type: Number,
    required: true
  },
  status: {
    type: String,
    enum: ["Draft", "Sent", "Paid", "Overdue", "Cancelled"],
    default: "Draft"
  },
  paymentTransactionId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "PaymentTransaction"
  },
  dueDate: {
    type: Date
  },
  paidDate: {
    type: Date
  },
  notes: {
    type: String,
    maxlength: [1000, "Notes cannot exceed 1000 characters"]
  },
  terms: {
    type: String,
    maxlength: [500, "Terms cannot exceed 500 characters"]
  },
  attachments: [{
    url: String,
    name: String,
    type: String,
    uploadedAt: {
      type: Date,
      default: Date.now
    }
  }],
  history: [{
    action: {
      type: String,
      enum: ["Created", "Sent", "Viewed", "Paid", "Overdue", "Cancelled", "Updated"],
      required: true
    },
    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User"
    },
    timestamp: {
      type: Date,
      default: Date.now
    },
    notes: String
  }],
  createdAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for performance
invoiceSchema.index({ requestId: 1 });
invoiceSchema.index({ projectId: 1, status: 1 });
invoiceSchema.index({ supplierId: 1, createdAt: -1 });
invoiceSchema.index({ requesterId: 1, createdAt: -1 });
invoiceSchema.index({ status: 1, dueDate: 1 });

// Pre-validate hook to generate invoice number
invoiceSchema.pre("validate", function (next) {
  if (this.isNew && !this.invoiceNumber) {
    const year = new Date().getFullYear();
    const timestamp = Date.now().toString(36).toUpperCase();
    this.invoiceNumber = `INV-${year}-${timestamp}`;
  }
  next();
});

// Pre-save hook to calculate net amount
invoiceSchema.pre("save", function (next) {
  if (this.isModified("totalAmount") || this.isModified("taxAmount") || this.isModified("discountAmount")) {
    this.netAmount = this.totalAmount + this.taxAmount - this.discountAmount;
  }
  next();
});

// Method to add history entry
invoiceSchema.methods.addHistory = async function (action, performedBy, notes = "") {
  if (!Array.isArray(this.history)) this.history = [];
  this.history.push({
    action,
    performedBy,
    notes,
    timestamp: new Date()
  });
  await this.save();
};

// Virtual for overdue check
invoiceSchema.virtual("isOverdue").get(function () {
  return this.status !== "Paid" && this.dueDate && new Date() > this.dueDate;
});

export default mongoose.model("Invoice", invoiceSchema);