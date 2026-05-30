import { body, param } from "express-validator";

export const createSurveyValidator = [
  body("projectId").isMongoId().withMessage("Valid projectId is required"),
  body("type")
    .optional()
    .isIn(["topographic", "geotechnical", "environmental", "structural", "other"])
    .withMessage("Invalid survey type"),
  body("location").optional().isString(),
  body("findings").optional().isString(),
];

export const createPermitValidator = [
  body("projectId").isMongoId().withMessage("Valid projectId is required"),
  body("permitType")
    .isIn(["building", "environmental", "electrical", "plumbing", "structural", "fire", "other"])
    .withMessage("Invalid permit type"),
  body("authorityName").trim().notEmpty().withMessage("Authority name is required"),
];

export const reviewPermitValidator = [
  param("id").isMongoId().withMessage("Invalid permit ID"),
  body("permitStatus")
    .isIn(["approved", "rejected"])
    .withMessage("Status must be approved or rejected"),
  body("rejectionReason")
    .optional()
    .isString(),
  body("notes").optional().isString(),
];

export const createBOQValidator = [
  body("projectId").isMongoId().withMessage("Valid projectId is required"),
  body("items")
    .isArray({ min: 1 })
    .withMessage("At least one BOQ item is required"),
  body("items.*.description")
    .trim()
    .notEmpty()
    .withMessage("Each item must have a description"),
  body("items.*.quantity")
    .isFloat({ min: 0.01 })
    .withMessage("Each item must have a positive quantity"),
  body("items.*.unit")
    .trim()
    .notEmpty()
    .withMessage("Each item must have a unit"),
  body("items.*.rate")
    .isFloat({ min: 0 })
    .withMessage("Each item must have a non-negative rate"),
];

export const createInspectionValidator = [
  body("projectId").isMongoId().withMessage("Valid projectId is required"),
  body("stageId")
    .isMongoId()
    .withMessage("Valid stageId is required"),
  body("status")
    .optional()
    .isIn(["pending", "passed", "failed", "in-progress"])
    .withMessage("Invalid status"),
  body("notes").optional().isString(),
];

export const approveInspectionValidator = [
  param("id").isMongoId().withMessage("Invalid inspection ID"),
  body("status")
    .isIn(["passed", "failed"])
    .withMessage("Status must be passed or failed"),
  body("comments").optional().isString(),
];

export const createCompletionValidator = [
  body("projectId").isMongoId().withMessage("Valid projectId is required"),
  body("notes").optional().isString(),
];

export const engineerSignOffValidator = [
  param("id").isMongoId().withMessage("Invalid completion ID"),
  body("signedByName").trim().notEmpty().withMessage("Signed by name is required"),
  body("signedByTitle").trim().notEmpty().withMessage("Signed by title is required"),
];

export const issueCertificateValidator = [
  param("id").isMongoId().withMessage("Invalid completion ID"),
  body("certificateNumber")
    .trim()
    .notEmpty()
    .withMessage("Certificate number is required"),
];

export const legalDocValidator = [
  body("projectId").isMongoId().withMessage("Valid projectId is required"),
  body("docType")
    .isIn([
      "contract",
      "agreement",
      "permit",
      "license",
      "insurance",
      "clearance",
      "certification",
      "other",
    ])
    .withMessage("Invalid document type"),
];

export const reviewLegalDocsValidator = [
  param("id").isMongoId().withMessage("Invalid legal doc ID"),
  body("status")
    .isIn(["approved", "rejected", "revision"])
    .withMessage("Status must be approved, rejected, or revision"),
  body("reviewNotes").optional().isString(),
];

export const submitPermitValidator = [
  param("id").isMongoId().withMessage("Invalid permit ID"),
];

export const dailyMaterialLogValidator = [
  body("projectId").isMongoId().withMessage("Valid projectId is required"),
  body("date").isISO8601().withMessage("Valid date is required"),
  body("materials")
    .isArray({ min: 1 })
    .withMessage("At least one material entry is required"),
  body("materials.*.name")
    .trim()
    .notEmpty()
    .withMessage("Each material must have a name"),
  body("materials.*.quantityUsed")
    .isFloat({ min: 0 })
    .withMessage("Quantity used must be non-negative"),
  body("materials.*.unit")
    .trim()
    .notEmpty()
    .withMessage("Each material must have a unit"),
];
