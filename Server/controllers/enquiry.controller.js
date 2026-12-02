import { Op } from 'sequelize';
import Enquiry from '../models/Enquiry.model.js';
import Customer from '../models/Customer.model.js';
import AppError from '../utils/AppError.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { getPagination } from '../utils/paginate.js';

export const getEnquiries = async (req, res, next) => {
  try {
    const { offset, limit, buildMeta } = getPagination(req.query);

    const where = {
      [Op.or]: [
        { isActive: true },
        { isActive: null }
      ]
    };

    if (req.query.status) {
      where.status = req.query.status;
    }

    if (req.query.search) {
      where[Op.and] = [
        {
          [Op.or]: [
            { name: { [Op.like]: `%${req.query.search}%` } },
            { mobile: { [Op.like]: `%${req.query.search}%` } },
            { description: { [Op.like]: `%${req.query.search}%` } },
          ]
        }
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
    const { name, mobile, description } = req.body;

    const enquiry = await Enquiry.create({
      name: name?.trim(),
      mobile: mobile?.trim(),
      description: description?.trim(),
      isActive: true,
      status: 'pending',
      createdBy: req.user?.id || null,
    });

    sendSuccess(res, 201, 'Enquiry logged successfully', { enquiry });
  } catch (error) {
    next(error);
  }
};

export const updateEnquiry = async (req, res, next) => {
  try {
    const enquiry = await Enquiry.findByPk(req.params.id);
    if (!enquiry || enquiry.isActive === false) {
      return next(new AppError('Enquiry not found', 404));
    }

    const updates = {};
    if (req.body.name !== undefined) { updates.name = req.body.name; }
    if (req.body.mobile !== undefined) { updates.mobile = req.body.mobile; }
    if (req.body.description !== undefined) { updates.description = req.body.description; }
    if (req.body.status !== undefined) { updates.status = req.body.status; }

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
    if (!enquiry || enquiry.isActive === false) {
      return next(new AppError('Enquiry not found', 404));
    }

    // 1. Check if the customer already exists in the Customer Directory
    let customer = await Customer.findOne({ where: { mobile: enquiry.mobile } });

    // 2. If not found, create new permanent customer record
    if (!customer) {
      customer = await Customer.create({
        name: enquiry.name,
        mobile: enquiry.mobile,
        notes: enquiry.description ? `Converted from enquiry: ${enquiry.description}` : null,
        createdBy: req.user?.id || null,
        isActive: true,
      });
    }

    // 3. Delete directly from the enquiries table so it is permanently removed from the pipeline
    await enquiry.destroy();

    sendSuccess(res, 200, 'Enquiry converted and removed from pipeline successfully', {
      customer,
    });
  } catch (error) {
    next(error);
  }
};