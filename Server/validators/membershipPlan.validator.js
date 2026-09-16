import Joi from 'joi';

const activitySchema = Joi.object({
  serviceId: Joi.alternatives().try(Joi.number().integer().positive(), Joi.string()).required(),
  weight: Joi.number().integer().min(1).default(1),
});

export const createMembershipPlanSchema = Joi.object({
  name: Joi.string().trim().min(2).max(100).required(),
  price: Joi.number().min(0).required(),
  sessionRule: Joi.string().valid('fixed', 'unlimited').default('fixed'),
  sessionsCount: Joi.number().integer().min(0).allow(null).default(null),
  validityRule: Joi.string().valid('duration', 'no_expiry').default('duration'),
  validityValue: Joi.number().integer().min(1).allow(null).default(null),
  validityUnit: Joi.string().valid('Days', 'Weeks', 'Months', 'Years').allow(null).default(null),
  scopeRule: Joi.string().valid('all', 'specific').default('all'),
  activities: Joi.array().items(activitySchema).default([]),
  status: Joi.string().valid('Active', 'Draft', 'Archived').default('Draft'),
});

export const updateMembershipPlanSchema = Joi.object({
  name: Joi.string().trim().min(2).max(100),
  price: Joi.number().min(0),
  sessionRule: Joi.string().valid('fixed', 'unlimited'),
  sessionsCount: Joi.number().integer().min(0).allow(null),
  validityRule: Joi.string().valid('duration', 'no_expiry'),
  validityValue: Joi.number().integer().min(1).allow(null),
  validityUnit: Joi.string().valid('Days', 'Weeks', 'Months', 'Years').allow(null),
  scopeRule: Joi.string().valid('all', 'specific'),
  activities: Joi.array().items(activitySchema),
  status: Joi.string().valid('Active', 'Draft', 'Archived'),
}).min(1);

export const membershipPlanQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(50).default(10),
  search: Joi.string().trim().optional().allow(''),
  status: Joi.string().valid('Active', 'Draft', 'Archived').optional(),
});
