import multer from "multer";
import path from "path";
import fs from "fs";

// Ensure uploads directory exists
const uploadDir = "uploads/";
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}-${file.originalname}`);
  },
});

const fileFilter = (req, file, cb) => {
  const allowedTypes = ["image/jpeg", "image/png", "image/jpg", "application/pdf"];
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error("Invalid file type. Only JPEG, PNG, JPG, and PDF are allowed."), false);
  }
};

const multerInstance = multer({
  storage,
  fileFilter,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
});

// Single file — field name passed per route
export const upload = multerInstance;

// Multiple files in the same field (e.g. inspection images)
export const uploadMultiple = (fieldName, maxCount = 10) =>
  multerInstance.array(fieldName, maxCount);

// Multiple fields with different names (e.g. asBuiltDrawing + finalPhotos)
export const uploadFields = (fields) => multerInstance.fields(fields);
