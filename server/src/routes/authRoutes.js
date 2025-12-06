import express from "express";
import { 
  register, 
  login, 
  getProfile, 
  logout, 
  sendOtp, 
  verifyOtp 
} from "../controller/authController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

// OTP Routes
router.post("/send-otp", sendOtp);
router.post("/verify-otp", verifyOtp);

// Register & Login
router.post("/register", register);
router.post("/login", login);

// Protected
router.get("/me", protect, getProfile);
router.post("/logout", protect, logout);

export default router;
