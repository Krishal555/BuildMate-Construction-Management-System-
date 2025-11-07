import mongoose from "mongoose";

const priceHistorySchema = new mongoose.Schema({
  supplierCatalogId: { type: mongoose.Schema.Types.ObjectId, ref: "SupplierCatalog", required: true },
  price: Number,
  stockQty: Number,
  observedAt: { type: Date, default: Date.now }
});

export default mongoose.model("PriceHistory", priceHistorySchema);
