import { Op } from 'sequelize';
import Enquiry from '../models/Enquiry.model.js';
import Customer from '../models/Customer.model.js';
import AppError from '../utils/AppError.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { getPagination } from '../utils/paginate.js';
import { assertUniqueCustomerFields } from '../utils/customerUniqueness.js';

export const getEnquiries = async (req, res, next) => {
  try {
    const { offset, limit, buildMeta } = getPagination(req.query);

    const where = { isActive: true };
    if (req.query.status) {
      where.status = req.query.status;
    }
    if (req.query.search) {
      where[Op.or] = [
        { name: { [Op.like]: `%${req.query.search}%` } },
        { mobile: { [Op.like]: `%${req.query.search}%` } },
      ];
    }

    const { count, rows } = await Enquiry.findAndCountAll({
      where,
      offset,
      limit,
      order: [['createdAt', 'DESC']],
    });

    sendSuccess(res, 200, 'Enquiries fetched successfully', { enquiries: rows }, buildMeta(count));
  } catch (error) {
    next(error);
  }
};

export const createEnquiry = async (req, res, next) => {
  try {
    const enquiry = await Enquiry.create(req.body);
    sendSuccess(res, 201, 'Enquiry logged successfully', { enquiry });
  } catch (error) {
    next(error);
  }
};

export const updateEnquiry = async (req, res, next) => {
  try {
    const enquiry = await Enquiry.findByPk(req.params.id);
    if (!enquiry || !enquiry.isActive) {
      return next(new AppError('Enquiry not found', 404));
    }

    const updates = {};
    if (req.body.name !== undefined) { updates.name = req.body.name; }
    if (req.body.mobile !== undefined) { updates.mobile = req.body.mobile; }
    if (req.body.description !== undefined) { updates.description = req.body.description; }

    if (Object.keys(updates).length === 0) {
      return next(new AppError('No valid fields provided for update', 400));
    }

    await enquiry.update(updates);
    sendSuccess(res, 200, 'Enquiry updated successfully', { enquiry });
  } catch (error) {
    next(error);
  }
};

export const convertEnquiry = async (req, res, next) => {
  try {
    const enquiry = await Enquiry.findByPk(req.params.id);
    if (!enquiry || !enquiry.isActive) {
      return next(new AppError('Enquiry not found', 404));
    }
    if (enquiry.status === 'converted') {
      return next(new AppError('Enquiry has already been converted', 400));
    }

    await assertUniqueCustomerFields(enquiry.mobile, enquiry.email);

    const customer = await Customer.create({
      name: enquiry.name,
      mobile: enquiry.mobile,
    });

    await enquiry.update({
      status: 'converted',
      convertedCustomerId: customer.id,
    });

    sendSuccess(res, 200, 'Enquiry converted to customer successfully', {
      enquiry,
      customer,
    });
  } catch (error) {
    next(error);
  }
};
