import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Otp from './src/models/Otp.js';

dotenv.config();

mongoose.connect(process.env.MONGO_URI)
  .then(async () => {
    const latestOtp = await Otp.find().sort({ createdAt: -1 }).limit(3);
    console.log("=== LATEST OTPS IN DATABASE ===");
    latestOtp.forEach(otp => console.log(`${otp.email} (${otp.type}): ${otp.otp} (Verified: ${otp.verified})`));
    process.exit(0);
  })
  .catch(err => {
    console.error(err);
    process.exit(1);
  });
