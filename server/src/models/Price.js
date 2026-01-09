import mongoose from "mongoose";

const priceSchema = new mongoose.Schema(
  {
    materialName: { type: String, required: true },
    price: { type: Number, required: true },
    location: { type: String, required: true },

    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Company",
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

export default mongoose.model("Price", priceSchema);
