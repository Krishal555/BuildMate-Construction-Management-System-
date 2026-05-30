/**
 * Custom error class for operational (expected) errors.
 * - `statusCode`: HTTP status code (default 500)
 * - `message`: Human-readable error description
 * - `isOperational`: indicates a known/programmed error (vs unexpected bug)
 */
export class AppError extends Error {
  constructor(message, statusCode = 500) {
    super(message);
    this.success = false;
    this.statusCode = statusCode;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * Convenience factories for common HTTP errors.
 */
export const badRequest = (msg = "Bad request") => new AppError(msg, 400);
export const unauthorized = (msg = "Unauthorized") => new AppError(msg, 401);
export const forbidden = (msg = "Forbidden") => new AppError(msg, 403);
export const notFound = (msg = "Resource not found") => new AppError(msg, 404);
export const conflict = (msg = "Conflict") => new AppError(msg, 409);
