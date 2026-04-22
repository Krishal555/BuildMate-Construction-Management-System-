import mongoose from "mongoose";

const contractorSchema = new mongoose.Schema({
  name: { type: String, required: true },
  type: { type: String, required: true }, // e.g. "Civil Contractor", "Premium Contractor"
  location: { type: String, required: true },
  rating: { type: Number, default: 0 },
  reviews: { type: Number, default: 0 },
  projectsCompleted: { type: Number, default: 0 },
  experienceYears: { type: Number, default: 0 },
  specialties: [{ type: String }],
  verified: { type: Boolean, default: false },
  featured: { type: Boolean, default: false },
  avatar: { type: String }, // initials
  color: { type: String }, // UI badge color
  phone: { type: String },
  email: { type: String },
  priceRange: { type: String },
  bio: { type: String },
  certifications: [{ type: String }],
  onTimePercent: { type: Number, default: 0 },
  budgetPercent: { type: Number, default: 0 },
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: "User" }
}, { timestamps: true });

export default mongoose.model("Contractor", contractorSchema);
