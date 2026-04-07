import express from "express";
import { getCostEstimate, upsertCostEstimate } from "../controller/costController.js";

const router = express.Router({ mergeParams: true });

router.route("/")
  .get(getCostEstimate)
  .post(upsertCostEstimate)
  .put(upsertCostEstimate);

export default router;
