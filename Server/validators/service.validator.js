import Joi from 'joi';

export const createServiceSchema = Joi.object({
  serviceName: Joi.string().trim().min(2).max(100).required(),
  duration: Joi.number().integer().min(5).required().messages({
    'number.min': 'Duration must be at least 5 minutes',
  }),
  price: Joi.number().min(0).required().messages({
    'number.min': 'Price cannot be negative',
  }),
  category: Joi.string().trim().max(50).optional().allow(''),
  providedByIds: Joi.array().items(Joi.number().integer().positive()).default([]),
});

export const updateServiceSchema = Joi.object({
  serviceName: Joi.string().trim().min(2).max(100),
  duration: Joi.number().integer().min(5),
  price: Joi.number().min(0),
  category: Joi.string().trim().max(50).optional().allow(''),
  providedByIds: Joi.array().items(Joi.number().integer().positive()).optional(),
}).min(1);

export const serviceQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(50).default(10),
  search: Joi.string().trim().optional().allow(''),
});
