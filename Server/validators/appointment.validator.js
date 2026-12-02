import Joi from 'joi';
import { VALID_TIME_SLOTS } from '../models/Appointment.model.js';
import { localTodayStr } from '../utils/dateUtils.js';

export const createAppointmentSchema = Joi.object({
  customerId: Joi.number().integer().required().messages({
    'number.base': 'Invalid customer ID',
  }),
  serviceId: Joi.number().integer().optional(),
  staffId: Joi.number().integer().required().messages({
    'number.base': 'Invalid staff ID',
  }),
  bookingDate: Joi.date().iso().min(new Date(`${localTodayStr()}T00:00:00`)).required().messages({
    'date.min': 'Appointment date cannot be in the past',
  }),
  slotTime: Joi.string()
    .valid(...VALID_TIME_SLOTS)
    .required()
    .messages({ 'any.only': `Time slot must be one of: ${VALID_TIME_SLOTS.join(', ')}` }),
  duration: Joi.number().integer().min(5).max(480).optional(),
  notes: Joi.string().max(300).optional().allow(''),
});

export const updateAppointmentSchema = Joi.object({
  serviceId: Joi.number().integer(),
  staffId: Joi.number().integer(),
  bookingDate: Joi.alternatives().try(Joi.date().iso(), Joi.string()),
  slotTime: Joi.string().valid(...VALID_TIME_SLOTS),
  status: Joi.string().valid('scheduled', 'completed', 'cancelled', 'no-show'),
  duration: Joi.number().integer().min(5).max(480),
  notes: Joi.string().max(300).allow(''),
}).min(1);

export const appointmentQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(5000).default(500),
  all: Joi.alternatives().try(Joi.boolean(), Joi.string()).optional(),
  bookingDate: Joi.alternatives().try(Joi.date().iso(), Joi.string()).optional(),
  staffId: Joi.number().integer().optional(),
  customerId: Joi.number().integer().optional(),
  status: Joi.string().valid('scheduled', 'completed', 'cancelled', 'no-show').optional(),
  startDate: Joi.alternatives().try(Joi.date().iso(), Joi.string()).optional(),
  endDate: Joi.alternatives().try(Joi.date().iso(), Joi.string()).optional(),
  select: Joi.string().optional(),
}).unknown(true);