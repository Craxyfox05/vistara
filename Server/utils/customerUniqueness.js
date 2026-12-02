import { Op } from 'sequelize';
import Customer from '../models/Customer.model.js';
import AppError from '../utils/AppError.js';

const normalizeMobile = (mobile) => {
  let digits = String(mobile || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    digits = digits.slice(2);
  }
  return digits;
};

const buildMobileRegex = (mobile) => {
  const digits = normalizeMobile(mobile);
  if (!digits) {
    return null;
  }
  const body = digits.split('').map((d) => `[^0-9]*${d}`).join('');
  const prefix = digits.length === 10 ? '(91)?' : '';
  return `^${prefix}${body}[^0-9]*$`;
};

export const assertUniqueCustomerFields = async (mobile, email, excludeId = null) => {
  const where = {};
  if (excludeId) {
    where.id = { [Op.ne]: excludeId };
  }

  const mobileRegex = buildMobileRegex(mobile);
  if (mobileRegex) {
    const existingByMobile = await Customer.findOne({
      where: { ...where, mobile: { [Op.regexp]: mobileRegex } },
      attributes: ['id'],
    });
    if (existingByMobile) {
      throw new AppError('A customer with this mobile number already exists', 409);
    }
  }

  const normalizedEmail = email ? String(email).trim().toLowerCase() : '';
  if (normalizedEmail) {
    const existingByEmail = await Customer.findOne({
      where: { ...where, email: normalizedEmail },
      attributes: ['id'],
    });
    if (existingByEmail) {
      throw new AppError('A customer with this email address already exists', 409);
    }
  }
};
