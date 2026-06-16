import { body, param, query } from "express-validator";

export const createProjectValidator = [
  body("name").trim().notEmpty().withMessage("Project name is required"),
  body("description").optional().isString(),
  body("location").optional().isString(),
  body("startDate").optional().isISO8601().withMessage("Invalid start date"),
  body("endDate").optional().isISO8601().withMessage("Invalid end date"),
  body("budget").optional().isNumeric().withMessage("Budget must be a number"),
  body("projectType")
    .optional()
    .isIn(["residential", "commercial", "infrastructure", "industrial", "other"])
    .withMessage("Invalid project type"),
  body("status")
    .optional()
    .isIn(["planning", "in-progress", "completed", "on-hold", "cancelled"])
    .withMessage("Invalid status"),
];

export const updateProjectValidator = [
  param("id").isMongoId().withMessage("Invalid project ID"),
  body("name").optional().trim().notEmpty().withMessage("Project name cannot be empty"),
  body("description").optional().isString(),
  body("location").optional().isString(),
  body("startDate").optional().isISO8601().withMessage("Invalid start date"),
  body("endDate").optional().isISO8601().withMessage("Invalid end date"),
  body("budget").optional().isNumeric().withMessage("Budget must be a number"),
  body("status")
    .optional()
    .isIn(["planning", "in-progress", "completed", "on-hold", "cancelled"])
    .withMessage("Invalid status"),
];

export const inviteCollaboratorValidator = [
  param("id").isMongoId().withMessage("Invalid project ID"),
  body("email").isEmail().withMessage("Valid email is required").normalizeEmail(),
  body("role")
    .optional()
    .isIn(["admin", "engineer", "contractor", "supplier", "client"])
    .withMessage("Invalid role"),
  body("permission").optional().isString(),
];

export const projectIdValidator = [
  param("id").isMongoId().withMessage("Invalid project ID"),
];

export const projectQueryValidator = [
  query("status")
    .optional()
    .isIn(["planning", "in-progress", "completed", "on-hold", "cancelled"])
    .withMessage("Invalid status filter"),
  query("page")
    .optional()
    .isInt({ min: 1 })
    .withMessage("Page must be a positive integer"),
  query("limit")
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage("Limit must be between 1 and 100"),
];
