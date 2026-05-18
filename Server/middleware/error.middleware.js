import logger from '../utils/logger.js';

const errorHandler = (err, req, res, _next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';

  if (err.name === 'SequelizeValidationError') {
    const messages = err.errors.map((e) => e.message);
    message = messages.join('. ');
    statusCode = 422;
  }

  if (err.name === 'SequelizeUniqueConstraintError') {
    const field = err.errors?.[0]?.path || 'field';
    message = `Duplicate value for '${field}'. Please use a different value.`;
    statusCode = 409;
  }

  if (err.name === 'SequelizeForeignKeyConstraintError') {
    message = 'Referenced record not found. Please check the ID and try again.';
    statusCode = 400;
  }

  if (err.name === 'SequelizeDatabaseError') {
    message = 'Invalid input format. Please check your data.';
    statusCode = 400;
  }

  if (err.name === 'JsonWebTokenError') {
    message = 'Invalid token. Please log in again.';
    statusCode = 401;
  }

  if (err.name === 'TokenExpiredError') {
    message = 'Token expired. Please log in again.';
    statusCode = 401;
  }

  if (statusCode >= 500) {
    logger.error(`${req.method} ${req.originalUrl} → ${statusCode}: ${err.stack || message}`);
  }

  const response = { success: false, message };

  if (process.env.NODE_ENV === 'development' && statusCode >= 500) {
    response.stack = err.stack;
  }

  res.status(statusCode).json(response);
};

export default errorHandler;
