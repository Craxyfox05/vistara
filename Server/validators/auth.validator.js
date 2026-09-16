import Joi from 'joi';

export const registerSchema = Joi.object({
  name: Joi.string().trim().min(2).max(100).required(),
  email: Joi.string().email().lowercase().required(),
  phone: Joi.string()
    .pattern(/^[0-9+\-\s()]{7,15}$/)
    .optional()
    .messages({ 'string.pattern.base': 'Please provide a valid phone number' }),
  password: Joi.string().min(8).max(72).required().messages({
    'string.min': 'Password must be at least 8 characters',
  }),
  role: Joi.string().valid('admin', 'staff').default('staff'),
});

export const loginSchema = Joi.object({
  email: Joi.string().email().lowercase().required(),
  password: Joi.string().required(),
});

export const refreshSchema = Joi.object({
  refreshToken: Joi.string().required(),
});

export const resetPasswordSchema = Joi.object({
  password: Joi.string().min(6).max(72).required().messages({
    'string.min': 'Password must be at least 6 characters',
  }),
});

export const adminResetPasswordSchema = Joi.object({
  userId: Joi.number().integer().positive().required(),
  password: Joi.string().min(8).max(72).required().messages({
    'string.min': 'Password must be at least 8 characters',
  }),
});
