import Joi from 'joi';

export const createEnquirySchema = Joi.object({
  name: Joi.string().trim().min(2).max(100).required(),
  mobile: Joi.string()
    .pattern(/^[0-9+\-\s()]{7,15}$/)
    .required()
    .messages({ 'string.pattern.base': 'Please provide a valid mobile number' }),
  description: Joi.string().trim().max(1000).optional().allow(''),
});

export const updateEnquirySchema = Joi.object({
  name: Joi.string().trim().min(2).max(100).optional(),
  mobile: Joi.string()
    .pattern(/^[0-9+\-\s()]{7,15}$/)
    .optional()
    .messages({ 'string.pattern.base': 'Please provide a valid mobile number' }),
  description: Joi.string().trim().max(1000).optional().allow(''),
}).min(1);

export const enquiryQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(50).default(10),
  search: Joi.string().trim().optional().allow(''),
  status: Joi.string().valid('pending', 'converted').optional(),
});
