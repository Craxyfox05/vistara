import xss from 'xss';

const stripHtml = (value) => {
  if (typeof value === 'string') {
    return xss(value, {
      whiteList: {},
      stripIgnoreTag: true,
      stripIgnoreTagBody: ['script', 'style'],
    });
  }
  if (Array.isArray(value)) {
    return value.map(stripHtml);
  }
  if (value && typeof value === 'object') {
    const sanitized = {};
    for (const key of Object.keys(value)) {
      sanitized[key] = stripHtml(value[key]);
    }
    return sanitized;
  }
  return value;
};

export const sanitizeBody = (req, res, next) => {
  if (req.body) {
    req.body = stripHtml(req.body);
  }
  next();
};
