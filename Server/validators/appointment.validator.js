import Joi from 'joi';
import { VALID_TIME_SLOTS } from '../models/Appointment.model.js';

export const createAppointmentSchema = Joi.object({
  customerId: Joi.number().integer().required().messages({
    'number.base': 'Invalid customer ID',
  }),
  serviceId: Joi.number().integer().optional(),
  staffId: Joi.number().integer().required().messages({
    'number.base': 'Invalid staff ID',
  }),
  bookingDate: Joi.date().iso().min('now').required().messages({
    'date.min': 'Appointment date cannot be in the past',
  }),
  slotTime: Joi.string()
    .valid(...VALID_TIME_SLOTS)
    .required()
    .messages({ 'any.only': `Time slot must be one of: ${VALID_TIME_SLOTS.join(', ')}` }),
  notes: Joi.string().max(300).optional().allow(''),
});

export const updateAppointmentSchema = Joi.object({
  serviceId: Joi.number().integer(),
  staffId: Joi.number().integer(),
  bookingDate: Joi.date().iso(),
  slotTime: Joi.string().valid(...VALID_TIME_SLOTS),
  status: Joi.string().valid('scheduled', 'completed', 'cancelled', 'no-show'),
  notes: Joi.string().max(300).allow(''),
}).min(1);

export const appointmentQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(50).default(10),
  bookingDate: Joi.date().iso().optional(),
  staffId: Joi.number().integer().optional(),
  customerId: Joi.number().integer().optional(),
  status: Joi.string().valid('scheduled', 'completed', 'cancelled', 'no-show').optional(),
  startDate: Joi.date().iso().optional(),
  endDate: Joi.date().iso().optional(),
  select: Joi.string().optional(),
});
