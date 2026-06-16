import mongoose from "mongoose";

const paymentTransactionSchema = new mongoose.Schema({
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
  payerId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: "User", 
    required: true 
  },
  payeeId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: "User", 
    required: true 
  },
  amount: { 
    type: Number, 
    required: true, 
    min: [0, "Amount cannot be negative"] 
  },
  paymentMethod: { 
    type: String, 
    enum: ["Khalti", "Cash", "Bank Transfer"], 
    required: true 
  },
  status: { 
    type: String, 
    enum: ["Pending", "Completed", "Failed", "Refunded"], 
    default: "Pending" 
  },
  transactionId: { 
    type: String, 
    sparse: true, 
    unique: true 
  },
  khaltiPidx: { 
    type: String, 
    index: { sparse: true }
  },
  khaltiResponse: {
    type: Object,
    default: null
  },
  receiptNumber: {
    type: String,
    unique: true,
    sparse: true
  },
  notes: { 
    type: String, 
    maxlength: [500, "Notes cannot exceed 500 characters"] 
  },
  verifiedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User"
  },
  verifiedAt: {
    type: Date
  },
  paidAt: {
    type: Date
  },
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
paymentTransactionSchema.index({ requestId: 1, status: 1 });
paymentTransactionSchema.index({ projectId: 1, createdAt: -1 });
paymentTransactionSchema.index({ payerId: 1, createdAt: -1 });
paymentTransactionSchema.index({ payeeId: 1, createdAt: -1 });

// Pre-save hook to generate receipt number
paymentTransactionSchema.pre("save", function(next) {
  if (this.isNew && !this.receiptNumber) {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 6).toUpperCase();
    this.receiptNumber = `RCPT-${timestamp}-${random}`;
  }
  next();
});

// Virtual for transaction summary
paymentTransactionSchema.virtual("summary").get(function() {
  return {
    amount: this.amount,
    method: this.paymentMethod,
    status: this.status,
    date: this.paidAt || this.createdAt
  };
});

export default mongoose.model("PaymentTransaction", paymentTransactionSchema);