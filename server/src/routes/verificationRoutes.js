import express from "express";
import { getVerifications, submitVerification, updateVerificationStatus } from "../controller/verificationController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";

const router = express.Router();

router.route("/")
  .get(protect, authorize("admin"), getVerifications)
  .post(protect, submitVerification);

router.route("/:id")
  .put(protect, authorize("admin"), updateVerificationStatus);

export default router;
