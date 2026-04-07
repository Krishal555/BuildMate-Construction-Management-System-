import express from "express";
import { getLabourRates, createLabourRate, estimateTaskLabour } from "../controller/labourController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";

const router = express.Router();

router.route("/rates")
  .get(protect, getLabourRates)
  .post(protect, authorize("admin"), createLabourRate);

router.route("/estimate")
  .post(protect, authorize("admin", "pm", "engineer"), estimateTaskLabour);

export default router;
