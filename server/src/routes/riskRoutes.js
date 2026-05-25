import express from "express";
import { getRisks, createRisk, updateRisk } from "../controller/riskController.js";
import { protect } from "../middleware/authMiddleware.js";
import { projectAccess } from "../middleware/projectAccessMiddleware.js";

const router = express.Router({ mergeParams: true });

router.use(protect, projectAccess);

router.route("/")
  .get(getRisks)
  .post(createRisk);

router.route("/:riskId")
  .put(updateRisk);

export default router;
