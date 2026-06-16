/**
 * Wraps async route handlers to catch rejected promises
 * and forward them to the global error middleware.
 */
export const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};
