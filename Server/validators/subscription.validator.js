import Joi from 'joi';

export const createSubscriptionSchema = Joi.object({
  customerId: Joi.number().integer().positive().required(),
  planId: Joi.number().integer().positive().optional().allow(null),
  planName: Joi.string().trim().min(2).max(100).required(),
  startDate: Joi.date().iso().required(),
  endDate: Joi.date().iso().optional().allow(null),
  amountPaid: Joi.number().min(0).default(0),
  paymentMethod: Joi.string().trim().max(30).default('Card'),
  sessionsTotal: Joi.number().integer().min(0),
  sessionsUsed: Joi.number().integer().min(0).default(0),
});

export const useSubscriptionSchema = Joi.object({
  appointmentId: Joi.number().integer().positive().optional().allow(null),
  serviceName: Joi.string().trim().max(150).required(),
  duration: Joi.string().trim().max(20).optional().allow(null),
  sessionsConsumed: Joi.number().integer().min(1).default(1),
  staffName: Joi.string().trim().max(100).optional().allow(''),
  staff: Joi.string().trim().max(100).optional().allow(''),
});

export const subscriptionQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(50).default(10),
  customerId: Joi.number().integer().positive().optional(),
  status: Joi.string().valid('Active', 'Expired', 'Exhausted', 'Cancelled').optional(),
});
