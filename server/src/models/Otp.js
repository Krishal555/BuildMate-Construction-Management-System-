import mongoose from "mongoose";

const otpSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, lowercase: true, trim: true },
    otp: { type: String, required: true },
    verified: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// OTP auto-expires in 5 minutes
otpSchema.index({ createdAt: 1 }, { expireAfterSeconds: 300 });

export default mongoose.model("Otp", otpSchema);
