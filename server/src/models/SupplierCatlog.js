import mongoose from "mongoose";

const supplierCatalogSchema = new mongoose.Schema({
  supplierId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  materialId: { type: mongoose.Schema.Types.ObjectId, ref: "Material", required: true },
  price: Number,
  stockQty: Number,
  lastUpdated: { type: Date, default: Date.now }
});

export default mongoose.model("SupplierCatalog", supplierCatalogSchema);
