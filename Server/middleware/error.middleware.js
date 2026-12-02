import logger from '../utils/logger.js';

const errorHandler = (err, req, res, _next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';

  // 1. Validation error from Sequelize models
  if (err.name === 'SequelizeValidationError') {
    const messages = err.errors ? err.errors.map((e) => e.message) : [err.message];
    message = messages.join('. ');
    statusCode = 422;
  }

  // 2. Duplicate key error
  if (err.name === 'SequelizeUniqueConstraintError') {
    const field = err.errors?.[0]?.path || 'field';
    message = `Duplicate value for '${field}'. Please use a different value.`;
    statusCode = 409;
  }

  // 3. Foreign key failure
  if (err.name === 'SequelizeForeignKeyConstraintError') {
    message = `Referenced record not found (${err.table || 'foreign key constraint'}). Please verify IDs.`;
    statusCode = 400;
  }

  // 4. Raw Database Error (exposes exact SQL error instead of masking it)
  if (err.name === 'SequelizeDatabaseError') {
    console.error('--- RAW SQL ERROR DETAIL ---:', {
      sql: err.sql,
      parameters: err.parameters,
      original: err.original?.message,
    });
    message = err.original?.sqlMessage || err.original?.message || err.message || 'Database error occurred';
    statusCode = 400;
  }

  // 5. JWT errors
  if (err.name === 'JsonWebTokenError') {
    message = 'Invalid token. Please log in again.';
    statusCode = 401;
  }

  if (err.name === 'TokenExpiredError') {
    message = 'Token expired. Please log in again.';
    statusCode = 401;
  }

  if (typeof message === 'string' && message.startsWith('CORS blocked')) {
    statusCode = 403;
  }

  // Always log the actual failure in your server terminal
  logger.error(`${req.method} ${req.originalUrl} → ${statusCode}: ${err.message || message}`);
  if (err.original) {
    logger.error(`Underlying DB Error: ${err.original.sqlMessage || err.original.message}`);
  }

  const response = { success: false, message };

  if (process.env.NODE_ENV === 'development' || !process.env.NODE_ENV) {
    response.stack = err.stack;
    if (err.original?.sqlMessage) {
      response.sqlMessage = err.original.sqlMessage;
    }
  }

  res.status(statusCode).json(response);
};

export default errorHandler;