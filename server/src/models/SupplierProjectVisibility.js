import mongoose from "mongoose";

/**
 * SupplierProjectVisibility
 * Tracks projects that a supplier has hidden from their own dashboard.
 * Does NOT affect project visibility for other roles.
 */
const supplierProjectVisibilitySchema = new mongoose.Schema(
  {
    supplierId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      required: true,
    },
    hidden: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

supplierProjectVisibilitySchema.index({ supplierId: 1, projectId: 1 }, { unique: true });
supplierProjectVisibilitySchema.index({ supplierId: 1, hidden: 1 });

export default mongoose.model("SupplierProjectVisibility", supplierProjectVisibilitySchema);
