import express from "express";
import { uploadDocument, getDocuments, deleteDocument } from "../controller/documentController.js";
import { protect } from "../middleware/authMiddleware.js";
import { requirePermission } from "../middleware/rbacMiddleware.js";

const router = express.Router();

router.post("/", protect, requirePermission("project:document"), uploadDocument);
router.get("/", protect, getDocuments);
router.delete("/:id", protect, requirePermission("project:document"), deleteDocument);

export default router;
