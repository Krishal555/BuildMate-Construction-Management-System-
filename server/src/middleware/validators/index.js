// Validation middleware retained for potential future use but not imported elsewhere.
// Exported functions intentionally left empty.

export const validate = (req, res, next) => next();
export const validateFile = (fieldName, message) => (req, res, next) => next();

export * from "./authValidators.js";
export * from "./projectValidators.js";
export * from "./purchaseValidators.js";
export * from "./lifecycleValidators.js";





