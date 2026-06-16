import express from "express";
import { getAuditLogs, deleteAuditLog } from "../controller/auditLogController.js";
import { protect } from "../middleware/authMiddleware.js";
import { requireAdmin } from "../middleware/rbac.js";

const router = express.Router();

router.get("/", protect, requireAdmin, getAuditLogs);
router.delete("/:id", protect, requireAdmin, deleteAuditLog);

export default router;
