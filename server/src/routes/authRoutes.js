import express from "express";
import {
  register,
  login,
  getProfile,
  logout,
  sendOtp,
  verifyOtp,
  resetPassword,
  updateProfile,
  updatePassword
} from "../controller/authController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

// OTP & Password reset
router.post("/send-otp", sendOtp);
router.post("/verify-otp", verifyOtp);
router.post("/reset-password", resetPassword);

// Register & Login
router.post("/register", register);
router.post("/login", login);

// Protected
router.get("/me", protect, getProfile);
router.put("/profile", protect, updateProfile);
router.put("/update-password", protect, updatePassword);
router.post("/logout", protect, logout);

export default router;
