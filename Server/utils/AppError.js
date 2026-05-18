/**
 * Custom operational error class.
 * Distinguishes between programmer errors (bugs) and operational errors
 * (expected failures like 404, 401 etc.) for proper error handling.
 */
class AppError extends Error {
  /**
   * @param {string} message - Human-readable error message
   * @param {number} statusCode - HTTP status code
   */
  constructor(message, statusCode) {
    super(message);
    this.statusCode = statusCode;
    this.status = `${statusCode}`.startsWith('4') ? 'fail' : 'error';
    this.isOperational = true; // Flag to identify expected errors

    // Capture the stack trace, excluding this constructor
    Error.captureStackTrace(this, this.constructor);
  }
}

export default AppError;
