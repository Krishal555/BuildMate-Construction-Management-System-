import mongoose from "mongoose";

const priceSchema = new mongoose.Schema(
  {
    materialName: { type: String, required: true },
    price: { type: Number, required: true },
    location: { type: String, required: true },

    tenantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Tenant",
      required: true
    },
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Tenant",
      required: true
    },
    supplier: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Supplier",
      required: true
    }
  },
  { timestamps: true }
);

priceSchema.index({ tenantId: 1 });
priceSchema.index({ materialName: 1 });
priceSchema.index({ supplier: 1 });

export default mongoose.model("Price", priceSchema);
