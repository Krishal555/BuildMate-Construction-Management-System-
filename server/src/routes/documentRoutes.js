import express from "express";
import { uploadDocument, getDocuments, deleteDocument } from "../controller/documentController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/", protect, uploadDocument);
router.get("/", protect, getDocuments);
router.delete("/:id", protect, deleteDocument);

export default router;
