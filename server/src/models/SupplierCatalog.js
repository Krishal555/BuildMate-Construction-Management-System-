import mongoose from "mongoose";

const SupplierCatalogSchema = new mongoose.Schema({
  supplierId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  companyId: { type: mongoose.Schema.Types.ObjectId, ref: "Company" }, // optional if admin assigns company
  materialId: { type: mongoose.Schema.Types.ObjectId, ref: "Material", required: true },
  price: { type: Number, required: true },
  location: { type: String, required: true },
  availability: { type: Boolean, default: true },
}, { timestamps: true });

export default mongoose.model("SupplierCatalog", SupplierCatalogSchema);
