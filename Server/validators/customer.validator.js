import Joi from 'joi';

export const createCustomerSchema = Joi.object({
  name: Joi.string().trim().min(2).max(100).required(),
  mobile: Joi.string()
    .pattern(/^[0-9+\-\s()]{7,15}$/)
    .required()
    .messages({ 'string.pattern.base': 'Please provide a valid mobile number' }),
  email: Joi.string().email().lowercase().optional(),
  gender: Joi.string().valid('male', 'female').optional(),
  address: Joi.string().optional().allow(''),
  membership: Joi.string().valid('new', 'regular', 'premium').default('new'),
  notes: Joi.string().max(500).optional().allow(''),
});

export const updateCustomerSchema = Joi.object({
  name: Joi.string().trim().min(2).max(100),
  mobile: Joi.string().pattern(/^[0-9+\-\s()]{7,15}$/),
  email: Joi.string().email().lowercase(),
  gender: Joi.string().valid('male', 'female'),
  address: Joi.string().allow(''),
  membership: Joi.string().valid('new', 'regular', 'premium'),
  notes: Joi.string().max(500).allow(''),
  isActive: Joi.boolean(),
}).min(1); // At least one field required for update

export const customerQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(50).default(10),
  search: Joi.string().trim().optional().allow(''),
  membership: Joi.string().valid('new', 'regular', 'premium').optional(),
  cursor: Joi.number().integer().optional(),
  select: Joi.string().optional(),
});
