import Joi from 'joi';

const serviceItemSchema = Joi.object({
  name: Joi.string().trim().min(1).max(100).required(),
  price: Joi.number().min(0).required(),
  quantity: Joi.number().integer().min(1).default(1),
});

export const createInvoiceSchema = Joi.object({
  customerId: Joi.number().integer().optional().messages({
    'number.base': 'Invalid customer ID',
  }),
  guestCustomerName: Joi.string().trim().max(100).optional().allow(''),
  guestCustomerMobile: Joi.string().trim().max(20).optional().allow(''),
  services: Joi.array().items(serviceItemSchema).min(1).required().messages({
    'array.min': 'At least one service is required',
  }),
  discount: Joi.number().min(0).default(0),
  paymentMode: Joi.string().valid('UPI', 'Cash', 'Card', 'NetBanking', 'Cheque').required(),
  paymentStatus: Joi.string().valid('pending', 'paid', 'partial').default('paid'),
  notes: Joi.string().max(300).optional().allow(''),
  date: Joi.date().iso().optional(),
  staffId: Joi.number().integer().optional().messages({
    'number.base': 'Invalid staff ID',
  }),
}).custom((value, helpers) => {
  if (!value.customerId && !value.guestCustomerName) {
    return helpers.message('Either customerId or guestCustomerName is required');
  }
  return value;
});

export const updateInvoiceSchema = Joi.object({
  paymentMode: Joi.string().valid('UPI', 'Cash', 'Card', 'NetBanking', 'Cheque'),
  paymentStatus: Joi.string().valid('pending', 'paid', 'partial'),
  notes: Joi.string().max(300).allow(''),
  date: Joi.date().iso(),
}).min(1);

export const invoiceQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(50).default(10),
  customerId: Joi.number().integer().optional(),
  startDate: Joi.date().iso().optional(),
  endDate: Joi.date().iso().optional(),
  paymentMode: Joi.string().valid('UPI', 'Cash', 'Card', 'NetBanking', 'Cheque').optional(),
  paymentStatus: Joi.string().valid('pending', 'paid', 'partial').optional(),
  select: Joi.string().optional(),
});
