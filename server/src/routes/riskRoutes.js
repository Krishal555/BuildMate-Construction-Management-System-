import express from "express";
import { getRisks, createRisk, updateRisk } from "../controller/riskController.js";

const router = express.Router({ mergeParams: true });

router.route("/")
  .get(getRisks)
  .post(createRisk);

router.route("/:riskId")
  .put(updateRisk);

export default router;
