import Joi from 'joi';

export const createInventorySchema = Joi.object({
  productName: Joi.string().trim().min(2).max(150).required(),
  quantity: Joi.number().integer().min(0).required(),
  unit: Joi.string().trim().max(20).default('pcs'),
  supplier: Joi.string().trim().max(150).optional().allow(''),
  costPrice: Joi.number().min(0).optional(),
  lowStockThreshold: Joi.number().integer().min(0).default(10),
});

export const updateInventorySchema = Joi.object({
  productName: Joi.string().trim().min(2).max(150),
  quantity: Joi.number().integer().min(0),
  unit: Joi.string().trim().max(20),
  supplier: Joi.string().trim().max(150).allow(''),
  costPrice: Joi.number().min(0),
  lowStockThreshold: Joi.number().integer().min(0),
  isActive: Joi.boolean(),
}).min(1);

export const inventoryQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(50).default(10),
  search: Joi.string().trim().optional().allow(''),
  lowStock: Joi.boolean().optional(),
  select: Joi.string().optional(),
});
