import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import { getReports } from "../controller/reportsController.js";

const router = express.Router();

router.get("/", protect, getReports);

export default router;
