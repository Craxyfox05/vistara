/**
 * Recursively cleans inputs without throwing false "Invalid input format" errors
 * and without breaking hyphens, numbers, or dates.
 */
const cleanValue = (val) => {
  if (typeof val === 'string') {
    // Strip HTML/script tags safely
    return val.replace(/<[^>]*>?/gm, '').trim();
  }
  if (Array.isArray(val)) {
    return val.map(cleanValue);
  }
  if (val !== null && typeof val === 'object') {
    const cleaned = {};
    for (const key of Object.keys(val)) {
      cleaned[key] = cleanValue(val[key]);
    }
    return cleaned;
  }
  return val;
};

export const sanitizeBody = (req, res, next) => {
  if (req.body && typeof req.body === 'object') {
    req.body = cleanValue(req.body);
  }
  next();
};

export const sanitizeQuery = (req, res, next) => {
  if (req.query && typeof req.query === 'object') {
    req.query = cleanValue(req.query);
  }
  next();
};

export const sanitizeParam = (req, res, next) => {
  if (req.params && typeof req.params === 'object') {
    req.params = cleanValue(req.params);
  }
  next();
};

export const sanitizeInput = (req, res, next) => {
  sanitizeBody(req, res, () => {
    sanitizeQuery(req, res, () => {
      sanitizeParam(req, res, next);
    });
  });
};

export default sanitizeInput;