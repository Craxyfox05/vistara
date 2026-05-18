import { Op } from 'sequelize';
import Customer from '../models/Customer.model.js';
import AppError from '../utils/AppError.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { getPagination, parseFieldSelect } from '../utils/paginate.js';

export const createCustomer = async (req, res, next) => {
  try {
    const customer = await Customer.create(req.body);
    sendSuccess(res, 201, 'Customer created successfully', { customer });
  } catch (error) {
    next(error);
  }
};

export const getCustomers = async (req, res, next) => {
  try {
    const { offset, limit, cursor, buildMeta } = getPagination(req.query);
    const fieldSelect = parseFieldSelect(req.query.select);

    const where = { isActive: true };

    if (req.query.search) {
      where[Op.or] = [
        { name: { [Op.like]: `%${req.query.search}%` } },
        { mobile: { [Op.like]: `%${req.query.search}%` } },
      ];
    }

    if (req.query.membership) {
      where.membership = req.query.membership;
    }

    if (cursor) {
      where.id = { [Op.gt]: cursor };
    }

    const { count, rows } = await Customer.findAndCountAll({
      where,
      attributes: fieldSelect || undefined,
      offset: cursor ? 0 : offset,
      limit,
      order: [['createdAt', 'DESC']],
    });

    sendSuccess(
      res,
      200,
      'Customers fetched successfully',
      { customers: rows },
      buildMeta(count, rows),
    );
  } catch (error) {
    next(error);
  }
};

export const getCustomer = async (req, res, next) => {
  try {
    const customer = await Customer.findByPk(req.params.id, {
      include: [{
        association: 'serviceHistory',
        attributes: ['invoiceNumber', 'finalAmount', 'date', 'paymentMode'],
        through: { attributes: [] },
      }],
    });

    if (!customer) {
      return next(new AppError('Customer not found', 404));
    }

    sendSuccess(res, 200, 'Customer fetched successfully', { customer });
  } catch (error) {
    next(error);
  }
};

export const updateCustomer = async (req, res, next) => {
  try {
    const customer = await Customer.findByPk(req.params.id);
    if (!customer) {
      return next(new AppError('Customer not found', 404));
    }

    await customer.update(req.body);
    sendSuccess(res, 200, 'Customer updated successfully', { customer });
  } catch (error) {
    next(error);
  }
};

export const deleteCustomer = async (req, res, next) => {
  try {
    const customer = await Customer.findByPk(req.params.id);
    if (!customer) {
      return next(new AppError('Customer not found', 404));
    }

    await customer.update({ isActive: false });
    sendSuccess(res, 200, 'Customer deactivated successfully');
  } catch (error) {
    next(error);
  }
};
