import { Op } from 'sequelize';
import Service from '../models/Service.model.js';
import AppError from '../utils/AppError.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { getPagination, parseFieldSelect } from '../utils/paginate.js';

export const createService = async (req, res, next) => {
  try {
    const service = await Service.create({
      ...req.body,
      createdBy: req.user.id,
    });
    const serviceWithCreator = await Service.findByPk(service.id, {
      include: [{ association: 'creator', attributes: ['id', 'name'] }],
    });
    sendSuccess(res, 201, 'Service created successfully', { service: serviceWithCreator });
  } catch (error) {
    if (error.name === 'SequelizeUniqueConstraintError') {
      return next(new AppError('A service with this name already exists', 409));
    }
    next(error);
  }
};

export const getServices = async (req, res, next) => {
  try {
    const { offset, limit, buildMeta } = getPagination(req.query);
    const fieldSelect = parseFieldSelect(req.query.select);

    const where = {};

    if (req.query.search) {
      where.serviceName = { [Op.like]: `%${req.query.search}%` };
    }

    const { count, rows } = await Service.findAndCountAll({
      where,
      attributes: fieldSelect || undefined,
      include: [{ association: 'creator', attributes: ['id', 'name'] }],
      offset,
      limit,
      order: [['serviceName', 'ASC']],
    });

    sendSuccess(res, 200, 'Services fetched successfully', { services: rows }, buildMeta(count));
  } catch (error) {
    next(error);
  }
};

export const getService = async (req, res, next) => {
  try {
    const service = await Service.findByPk(req.params.id);

    if (!service) {
      return next(new AppError('Service not found', 404));
    }

    sendSuccess(res, 200, 'Service fetched successfully', { service });
  } catch (error) {
    next(error);
  }
};

export const updateService = async (req, res, next) => {
  try {
    const service = await Service.findByPk(req.params.id);
    if (!service) {
      return next(new AppError('Service not found', 404));
    }

    await service.update(req.body);
    sendSuccess(res, 200, 'Service updated successfully', { service });
  } catch (error) {
    if (error.name === 'SequelizeUniqueConstraintError') {
      return next(new AppError('A service with this name already exists', 409));
    }
    next(error);
  }
};

export const deleteService = async (req, res, next) => {
  try {
    const service = await Service.findByPk(req.params.id);
    if (!service) {
      return next(new AppError('Service not found', 404));
    }

    await service.destroy();
    sendSuccess(res, 200, 'Service deleted successfully');
  } catch (error) {
    next(error);
  }
};
