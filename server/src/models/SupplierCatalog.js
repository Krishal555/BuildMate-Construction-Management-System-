import mongoose from "mongoose";

const SupplierCatalogSchema = new mongoose.Schema({
  supplierId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  tenantId: { type: mongoose.Schema.Types.ObjectId, ref: "Tenant", required: true },
  companyId: { type: mongoose.Schema.Types.ObjectId, ref: "Tenant" }, // optional if admin assigns company
  materialId: { type: mongoose.Schema.Types.ObjectId, ref: "Material", required: true },
  price: { type: Number, required: true },
  location: { type: String, required: true },
  availability: { type: Boolean, default: true },
}, { timestamps: true });

SupplierCatalogSchema.index({ supplierId: 1, materialId: 1, tenantId: 1 }, { unique: true });

export default mongoose.model("SupplierCatalog", SupplierCatalogSchema);
