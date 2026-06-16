import { body, param } from "express-validator";

export const createPurchaseRequestValidator = [
  body("items")
    .isArray({ min: 1 })
    .withMessage("At least one item is required"),
  body("items.*.materialId")
    .isMongoId()
    .withMessage("Each item must have a valid materialId"),
  body("items.*.quantity")
    .isInt({ min: 1 })
    .withMessage("Each item must have a valid quantity"),
  body("items.*.unit")
    .optional()
    .isString(),
  body("projectId")
    .isMongoId()
    .withMessage("Valid projectId is required"),
  body("priority")
    .optional()
    .isIn(["low", "medium", "high", "urgent"])
    .withMessage("Invalid priority"),
  body("notes")
    .optional()
    .isString(),
];

export const updatePurchaseRequestValidator = [
  param("id").isMongoId().withMessage("Invalid purchase request ID"),
  body("items")
    .optional()
    .isArray({ min: 1 })
    .withMessage("At least one item is required"),
  body("items.*.materialId")
    .optional()
    .isMongoId()
    .withMessage("Each item must have a valid materialId"),
  body("items.*.quantity")
    .optional()
    .isInt({ min: 1 })
    .withMessage("Each item must have a valid quantity"),
  body("priority")
    .optional()
    .isIn(["low", "medium", "high", "urgent"])
    .withMessage("Invalid priority"),
];

export const acceptRejectValidator = [
  param("id").isMongoId().withMessage("Invalid purchase request ID"),
  body("notes").optional().isString(),
  body("reason").optional().isString(),
];

export const paymentRequestValidator = [
  param("id").isMongoId().withMessage("Invalid purchase request ID"),
  body("notes").optional().isString(),
];

export const feedbackValidator = [
  param("id").isMongoId().withMessage("Invalid purchase request ID"),
  body("feedback").notEmpty().withMessage("Feedback is required"),
  body("rating")
    .isInt({ min: 1, max: 5 })
    .withMessage("Rating must be between 1 and 5"),
];
