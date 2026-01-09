import mongoose from "mongoose";

const supplierSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Company",
      required: true
    },
    contact: String
  },
  { timestamps: true }
);

export default mongoose.model("Supplier", supplierSchema);
