import mongoose from "mongoose";

const purchaseRequestSchema = new mongoose.Schema({
  projectId: { type: mongoose.Schema.Types.ObjectId, ref: "Project", required: true },
  requesterId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  supplierId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  status: { type: String, enum: ["pending","approved","rejected"], default: "pending" },
  totalAmount: Number,
  createdAt: { type: Date, default: Date.now }
});

export default mongoose.model("PurchaseRequest", purchaseRequestSchema);
