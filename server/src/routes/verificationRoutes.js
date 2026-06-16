import express from "express";
import { getVerifications, submitVerification, updateVerificationStatus } from "../controller/verificationController.js";
import { protect } from "../middleware/authMiddleware.js";
import { requireAdmin } from "../middleware/rbac.js";

const router = express.Router();

router.route("/")
  .get(protect, requireAdmin, getVerifications)
  .post(protect, submitVerification);

router.route("/:id")
  .put(protect, requireAdmin, updateVerificationStatus);

export default router;
