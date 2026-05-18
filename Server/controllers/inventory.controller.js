import { Op } from 'sequelize';
import { sequelize } from '../config/sequelize.js';
import Inventory from '../models/Inventory.model.js';
import AppError from '../utils/AppError.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { getPagination, parseFieldSelect } from '../utils/paginate.js';

export const addProduct = async (req, res, next) => {
  try {
    const product = await Inventory.create(req.body);
    sendSuccess(res, 201, 'Product added to inventory', { product });
  } catch (error) {
    next(error);
  }
};

export const getInventory = async (req, res, next) => {
  try {
    const { offset, limit, buildMeta } = getPagination(req.query);
    const fieldSelect = parseFieldSelect(req.query.select);

    const where = { isActive: true };

    if (req.query.search) {
      where.productName = { [Op.like]: `%${req.query.search}%` };
    }

    if (req.query.lowStock === 'true') {
      where[Op.and] = sequelize.where(
        sequelize.col('quantity'),
        '<=',
        sequelize.col('low_stock_threshold'),
      );
    }

    const { count, rows } = await Inventory.findAndCountAll({
      where,
      attributes: fieldSelect || undefined,
      offset,
      limit,
      order: [['productName', 'ASC']],
    });

    const enriched = rows.map((p) => {
      const plain = p.toJSON();
      plain.isLowStock = plain.quantity <= plain.lowStockThreshold;
      return plain;
    });

    sendSuccess(res, 200, 'Inventory fetched successfully', { products: enriched }, buildMeta(count));
  } catch (error) {
    next(error);
  }
};

export const updateProduct = async (req, res, next) => {
  try {
    const product = await Inventory.findByPk(req.params.id);
    if (!product) {return next(new AppError('Product not found', 404));}

    await product.update(req.body);

    const plain = product.toJSON();
    plain.isLowStock = plain.quantity <= plain.lowStockThreshold;

    sendSuccess(res, 200, 'Product updated successfully', { product: plain });
  } catch (error) {
    next(error);
  }
};

export const deleteProduct = async (req, res, next) => {
  try {
    const product = await Inventory.findByPk(req.params.id);
    if (!product) {return next(new AppError('Product not found', 404));}

    await product.update({ isActive: false });
    sendSuccess(res, 200, 'Product removed from inventory');
  } catch (error) {
    next(error);
  }
};
