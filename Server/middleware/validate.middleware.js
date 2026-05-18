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
    const { error, value } = schema.validate(req[source], {
      abortEarly: false,    // Return all errors at once, not just the first
      stripUnknown: true,   // Remove unknown fields (security: prevents field injection)
      allowUnknown: false,
    });

    if (error) {
      // Map Joi error details into a readable message
      const message = error.details.map((d) => d.message.replace(/['"]/g, '')).join('. ');
      return next(new AppError(message, 422));
    }

    // Replace request source with sanitized/coerced values
    req[source] = value;
    next();
  };
};

export default validate;
