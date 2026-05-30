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
  updatePassword,
  switchMode
} from "../controller/authController.js";
import { protect } from "../middleware/authMiddleware.js";

import { upload } from "../middleware/uploadMiddleware.js";
import {
  registerValidator,
  loginValidator,
  sendOtpValidator,
  verifyOtpValidator,
  resetPasswordValidator,
  updateProfileValidator,
  updatePasswordValidator,
} from "../middleware/validators/index.js";
import { validate } from "../middleware/validators/index.js";

const router = express.Router();

router.post("/send-otp", sendOtpValidator, validate, sendOtp);
router.post("/verify-otp", verifyOtpValidator, validate, verifyOtp);
router.post("/reset-password", resetPasswordValidator, validate, resetPassword);
router.post("/register", registerValidator, validate, upload.single("certificationPhoto"), register);
router.post("/login", loginValidator, validate, login);

router.get("/me", protect, getProfile);
router.put("/profile", protect, updateProfileValidator, validate, updateProfile);
router.put("/update-password", protect, updatePasswordValidator, validate, updatePassword);
router.put("/mode", protect, switchMode);
router.post("/logout", protect, logout);

export default router;
