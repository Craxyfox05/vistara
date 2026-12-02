import { Op } from 'sequelize';
import Service from '../models/Service.model.js';
import Staff from '../models/Staff.model.js';
import AppError from '../utils/AppError.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { getPagination, parseFieldSelect } from '../utils/paginate.js';

const PROVIDER_INCLUDE = {
  association: 'providers',
  attributes: ['id', 'name', 'role'],
  through: { attributes: [] },
  // Only active staff can appear as assigned professionals. A removed employee
  // is hard-deleted (cascading their service_providers links away), and a
  // deactivated one must never keep showing on the service.
  where: { isActive: true },
  required: false,
};

async function attachFallbackProvider(service) {
  const plain = service.toJSON();
  if ((!plain.providers || plain.providers.length === 0) && plain.providedById) {
    const staff = await Staff.findByPk(plain.providedById, {
      attributes: ['id', 'name', 'role'],
      where: { isActive: true },
    });
    if (staff) {
      plain.providers = [staff.toJSON()];
    }
  }
  return plain;
}

export const createService = async (req, res, next) => {
  try {
    const { providedByIds, ...serviceData } = req.body;
    const service = await Service.create({
      ...serviceData,
      createdBy: req.user.id,
    });

    if (providedByIds && providedByIds.length > 0) {
      await service.setProviders(providedByIds);
    }

    const serviceWithProviders = await Service.findByPk(service.id, {
      include: [PROVIDER_INCLUDE, { association: 'creator', attributes: ['id', 'name'] }],
    });
    sendSuccess(res, 201, 'Service created successfully', { service: await attachFallbackProvider(serviceWithProviders) });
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
      include: [
        PROVIDER_INCLUDE,
        { association: 'creator', attributes: ['id', 'name'] },
      ],
      offset,
      limit,
      order: [['serviceName', 'ASC']],
    });

    const enriched = await Promise.all(rows.map(attachFallbackProvider));
    sendSuccess(res, 200, 'Services fetched successfully', { services: enriched }, buildMeta(count));
  } catch (error) {
    next(error);
  }
};

export const getService = async (req, res, next) => {
  try {
    const service = await Service.findByPk(req.params.id, {
      include: [
        PROVIDER_INCLUDE,
        { association: 'creator', attributes: ['id', 'name'] },
      ],
    });

    if (!service) {
      return next(new AppError('Service not found', 404));
    }

    sendSuccess(res, 200, 'Service fetched successfully', { service: await attachFallbackProvider(service) });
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

    const { providedByIds, ...serviceData } = req.body;
    if (Object.keys(serviceData).length > 0) {
      await service.update(serviceData);
    }
    if (providedByIds) {
      await service.setProviders(providedByIds);
    }

    const updated = await Service.findByPk(service.id, {
      include: [PROVIDER_INCLUDE, { association: 'creator', attributes: ['id', 'name'] }],
    });
    sendSuccess(res, 200, 'Service updated successfully', { service: await attachFallbackProvider(updated) });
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
