import mongoose from "mongoose";

const purchaseRequestSchema = new mongoose.Schema({
  projectId: { type: mongoose.Schema.Types.ObjectId, ref: "Project", required: true },
  requesterId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  supplierId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  material: { type: String, required: true },
  materialId: { type: mongoose.Schema.Types.ObjectId, ref: "Material" },
  quantity: { type: String, required: true },
  status: { type: String, enum: ["Pending", "Approved", "Rejected"], default: "Pending" },
  paymentStatus: { type: String, enum: ["Unpaid", "Paid", "Pending Verification"], default: "Unpaid" },
  paymentMethod: { type: String, enum: ["Khalti", "Cash", "None"], default: "None" },
  khaltiPidx: String,
  totalAmount: Number,
  feedback: { type: String },
  rating: { type: Number, min: 1, max: 5 },
  isRead: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now }
});

export default mongoose.model("PurchaseRequest", purchaseRequestSchema);
