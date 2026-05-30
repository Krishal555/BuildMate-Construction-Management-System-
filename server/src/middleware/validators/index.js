import { validationResult } from "express-validator";

export const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: errors.array().map((e) => ({
        field: e.path,
        message: e.msg,
      })),
    });
  }
  next();
};

export const validateFile = (fieldName, message) =>
  (req, res, next) => {
    if (!req.file && !req.files) {
      return res.status(400).json({
        success: false,
        message: message || `${fieldName} is required`,
        errors: [{ field: fieldName, message: message || `${fieldName} is required` }],
      });
    }
    next();
  };

export * from "./authValidators.js";
export * from "./projectValidators.js";
export * from "./purchaseValidators.js";
export * from "./lifecycleValidators.js";
