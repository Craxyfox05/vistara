import Joi from 'joi';

export const createSubscriptionSchema = Joi.object({
  customerId: Joi.any().optional(),
  customerName: Joi.string().trim().allow('', null).optional(),
  customerMobile: Joi.any().optional(),
  customerEmail: Joi.string().allow('', null).optional(),

  planId: Joi.any().optional(),
  planName: Joi.string().allow('', null).optional(),
  membershipName: Joi.string().allow('', null).optional(),

  sessionsTotal: Joi.any().optional(),
  sessions: Joi.any().optional(),
  sessionsUsed: Joi.any().optional(),
  isUnlimitedSessions: Joi.any().optional(),
  sessionRule: Joi.any().optional(),

  startDate: Joi.any().optional(),
  endDate: Joi.any().optional(),
  expiryDate: Joi.any().optional(),
  durationMonths: Joi.any().optional(),

  amountPaid: Joi.any().optional(),
  price: Joi.any().optional(),
  paymentMethod: Joi.any().optional(),
  notes: Joi.any().optional(),
  status: Joi.any().optional(),
}).options({ allowUnknown: true, stripUnknown: false });

export const useSubscriptionSchema = Joi.object({
  appointmentId: Joi.any().optional(),
  serviceName: Joi.string().trim().required(),
  duration: Joi.any().optional(),
  sessionsConsumed: Joi.any().optional(),
  staffName: Joi.any().optional(),
  staff: Joi.any().optional(),
}).options({ allowUnknown: true, stripUnknown: false });

export const subscriptionQuerySchema = Joi.object({
  page: Joi.any().optional(),
  limit: Joi.any().optional(),
  customerId: Joi.any().optional(),
  status: Joi.any().optional(),
}).options({ allowUnknown: true, stripUnknown: false });