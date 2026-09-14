import { body } from "express-validator";

export const registerValidator = [
  body("name").trim().notEmpty().withMessage("Name is required"),
  body("email").isEmail().withMessage("Valid email is required").normalizeEmail(),
  body("password")
    .isLength({ min: 6 })
    .withMessage("Password must be at least 6 characters"),
  body("role")
    .optional()
    .isIn(["admin", "engineer", "contractor", "supplier", "client"]).withMessage("Invalid role"),
  body("phoneNumber")
    .optional()
    .isMobilePhone("any")
    .withMessage("Invalid phone number"),
  body("countryCode")
    .optional()
    .isString()
    .withMessage("Invalid country code"),
  body("panNumber")
    .optional()
    .isString()
    .withMessage("Invalid PAN number"),
];

export const loginValidator = [
  body("email").isEmail().withMessage("Valid email is required").normalizeEmail(),
  body("password").notEmpty().withMessage("Password is required"),
];

export const sendOtpValidator = [
  body("email").isEmail().withMessage("Valid email is required").normalizeEmail(),
];

export const verifyOtpValidator = [
  body("email").isEmail().withMessage("Valid email is required").normalizeEmail(),
  body("otp")
    .isLength({ min: 4, max: 6 })
    .isNumeric()
    .withMessage("OTP must be 4-6 digits"),
];

export const resetPasswordValidator = [
  body("email").isEmail().withMessage("Valid email is required").normalizeEmail(),
  body("otp")
    .isLength({ min: 4, max: 6 })
    .isNumeric()
    .withMessage("OTP must be 4-6 digits"),
  body("password")
    .isLength({ min: 6 })
    .withMessage("Password must be at least 6 characters"),
];

export const updateProfileValidator = [
  body("name").optional().trim().notEmpty().withMessage("Name cannot be empty"),
  body("phone").optional().isMobilePhone("any").withMessage("Invalid phone number"),
  body("bio").optional().isString(),
];

export const updatePasswordValidator = [
  body("currentPassword").notEmpty().withMessage("Current password is required"),
  body("newPassword")
    .isLength({ min: 6 })
    .withMessage("New password must be at least 6 characters"),
];
