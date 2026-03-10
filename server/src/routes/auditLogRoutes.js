import express from "express";
import { getAuditLogs, deleteAuditLog } from "../controller/auditLogController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/", protect, authorize("admin"), getAuditLogs);
router.delete("/:id", protect, authorize("admin"), deleteAuditLog);

export default router;
