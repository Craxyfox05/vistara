/**
 * Consistent API response builder.
 * All endpoints use these helpers to ensure a uniform response shape.
 *
 * Success shape:  { success: true,  message, data, meta }
 * Error shape:    { success: false, message, error? }
 */

/**
 * Send a success response.
 * @param {object} res - Express response object
 * @param {number} statusCode - HTTP status code (default 200)
 * @param {string} message - Human-readable message
 * @param {*} data - Response payload
 * @param {object} [meta] - Pagination or extra metadata
 */
export const sendSuccess = (res, statusCode = 200, message = 'Success', data = null, meta = null) => {
  const response = { success: true, message };
  if (data !== null) {response.data = data;}
  if (meta !== null) {response.meta = meta;}
  return res.status(statusCode).json(response);
};

/**
 * Send an error response.
 * @param {object} res - Express response object
 * @param {number} statusCode - HTTP status code (default 500)
 * @param {string} message - Human-readable error message
 * @param {*} [error] - Additional error detail (dev only)
 */
export const sendError = (res, statusCode = 500, message = 'Internal Server Error', error = null) => {
  const response = { success: false, message };
  if (error && process.env.NODE_ENV === 'development') {
    response.error = error;
  }
  return res.status(statusCode).json(response);
};
