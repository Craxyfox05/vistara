import Joi from 'joi';

export const createStaffSchema = Joi.object({
  name: Joi.string().trim().min(2).max(100).required(),
  email: Joi.string().email().lowercase().optional(),
  phone: Joi.string().pattern(/^[0-9+\-\s()]{7,15}$/).optional(),
  role: Joi.string().trim().min(2).max(50).required(),
  specialization: Joi.array().items(Joi.string().trim()).default([]),
  commission: Joi.number().min(0).max(100).default(0),
  userId: Joi.number().integer().optional(),
});

export const updateStaffSchema = Joi.object({
  name: Joi.string().trim().min(2).max(100),
  email: Joi.string().email().lowercase(),
  phone: Joi.string().pattern(/^[0-9+\-\s()]{7,15}$/),
  role: Joi.string().trim().min(2).max(50),
  specialization: Joi.array().items(Joi.string().trim()),
  commission: Joi.number().min(0).max(100),
  isActive: Joi.boolean(),
}).min(1);

export const attendanceSchema = Joi.object({
  date: Joi.date().iso().required(),
  status: Joi.string().valid('present', 'absent', 'half-day', 'leave').required(),
  checkIn: Joi.string().pattern(/^\d{2}:\d{2}$/).optional(),
  checkOut: Joi.string().pattern(/^\d{2}:\d{2}$/).optional(),
  notes: Joi.string().max(200).optional().allow(''),
});

export const staffQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(50).default(10),
  search: Joi.string().trim().optional().allow(''),
  role: Joi.string().trim().optional(),
  isActive: Joi.boolean().optional(),
  select: Joi.string().optional(),
});
