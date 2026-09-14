import { body, param, query } from "express-validator";

export const createProjectValidator = [
  body("title").trim().notEmpty().withMessage("Project title is required"),
  body("description").optional(),
  body("location").optional(),
  body("startDate").optional({ checkFalsy: true }).isISO8601().withMessage("Invalid start date"),
  body("endDate").optional({ checkFalsy: true }).isISO8601().withMessage("Invalid end date"),
  body("budget").optional({ checkFalsy: true }).isNumeric().withMessage("Budget must be a number"),
  body("projectType")
    .optional({ checkFalsy: true })
    .custom((val) => {
      if (!val) return true;
      const allowed = ["residential", "commercial", "infrastructure", "industrial", "renovation", "other"];
      return allowed.includes(val.toLowerCase());
    })
    .withMessage("Invalid project type"),


  body("clients")
    .optional()
    .isArray()
    .custom((arr) => arr.every((id) => typeof id === "string" && /^[a-fA-F0-9]{24}$/.test(id)))
    .withMessage("Invalid client IDs"),
  body("engineers")
    .optional()
    .isArray()
    .custom((arr) => arr.every((id) => typeof id === "string" && /^[a-fA-F0-9]{24}$/.test(id)))
    .withMessage("Invalid engineer IDs"),
  body("assignedContractors")
    .optional()
    .isArray()
    .custom((arr) => arr.every((id) => typeof id === "string" && /^[a-fA-F0-9]{24}$/.test(id)))
    .withMessage("Invalid contractor IDs"),
];

export const updateProjectValidator = [
  param("id").isMongoId().withMessage("Invalid project ID"),
  body("title").optional().trim().notEmpty().withMessage("Project title cannot be empty"),
  body("description").optional(),
  body("location").optional(),
  body("startDate").optional({ checkFalsy: true }).isISO8601().withMessage("Invalid start date"),
  body("endDate").optional({ checkFalsy: true }).isISO8601().withMessage("Invalid end date"),
  body("budget").optional({ checkFalsy: true }).isNumeric().withMessage("Budget must be a number"),
  body("projectType").optional().isString(),
  body("status").optional({ checkFalsy: true }).isIn(["Planned", "In Progress", "Completed", "On Hold", "Cancelled"]).withMessage("Invalid status"),
  body("clients").optional().isArray(),
  body("engineers").optional().isArray(),
  body("assignedContractors").optional().isArray(),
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
    .isIn(["Planned", "In Progress", "Completed", "On Hold", "Cancelled"])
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
