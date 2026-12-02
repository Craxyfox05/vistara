import AppError from '../utils/AppError.js';

/**
 * Generic Joi validation middleware factory.
 *
 * Usage in routes:
 *   router.post('/', validate(myJoiSchema), controller)
 *
 * By default validates req.body. Pass 'query' or 'params' for other sources.
 *
 * @param {import('joi').Schema} schema - Joi schema to validate against
 * @param {'body'|'query'|'params'} [source='body'] - Request property to validate
 */
const validate = (schema, source = 'body') => {
  return (req, res, next) => {
    if (!schema || typeof schema.validate !== 'function') {
      return next();
    }

    const { error, value } = schema.validate(req[source], {
      abortEarly: false,     // Collect all error messages
      stripUnknown: false,   // Keep input fields intact so req.body doesn't lose fields needed by controller
      allowUnknown: true,    // Prevent crashing on flexible form keys
    });

    if (error) {
      // Extract detailed failure reasons
      const message = error.details
        .map((d) => d.message.replace(/['"]/g, ''))
        .join('. ');

      console.error(`[Validation Error on ${req.method} ${req.originalUrl || req.url}]:`, message);
      return next(new AppError(message, 400));
    }

    // Merge validated / coerced values into req[source] without discarding other attributes
    req[source] = { ...req[source], ...value };
    next();
  };
};

export default validate;