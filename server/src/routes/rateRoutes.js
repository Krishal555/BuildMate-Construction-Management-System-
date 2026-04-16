import express from "express";
import { getRates, updateRate, initializeRates } from "../controller/rateController.js";

const router = express.Router();

router.get("/", getRates);
router.put("/:key", updateRate);
router.post("/init", initializeRates); // Normally protected in production

export default router;
