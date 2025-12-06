import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const userSchema = new mongoose.Schema({
  role: { type: String, enum: ["owner","contractor","engineer","supplier","admin"], default: "owner" },
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  phone: String,
  passwordHash: { type: String, required: true },
  company: String,
  address: String,
  verified: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now }
});

// REMOVE pre-save hashing to prevent double hashing
// We will hash password in the controller manually

// Compare password method
userSchema.methods.comparePassword = async function(password) {
  try {
    return await bcrypt.compare(password, this.passwordHash);
  } catch (error) {
    console.error("Password comparison error:", error);
    return false;
  }
};

export default mongoose.model("User", userSchema);
