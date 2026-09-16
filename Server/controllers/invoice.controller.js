import { Op } from 'sequelize';
import { sequelize } from '../config/sequelize.js';
import Invoice from '../models/Invoice.model.js';
import InvoiceServiceItem from '../models/InvoiceServiceItem.model.js';
import Customer from '../models/Customer.model.js';
import CustomerServiceHistory from '../models/CustomerServiceHistory.model.js';
import Inventory from '../models/Inventory.model.js';
import Payment from '../models/Payment.model.js';
import Staff from '../models/Staff.model.js';
import AppError from '../utils/AppError.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { getPagination, parseFieldSelect } from '../utils/paginate.js';
import logger from '../utils/logger.js';

export const createInvoice = async (req, res, next) => {
  try {
    const { customerId, services, discount, paymentMode, paymentStatus, notes, date, staffId, guestCustomerName, guestCustomerMobile } = req.body;

    let customer = null;
    if (customerId) {
      customer = await Customer.findByPk(customerId);
      if (!customer) {return next(new AppError('Customer not found', 404));}
      if (!customer.isActive) {return next(new AppError('Cannot create invoice for deactivated customer', 400));}
    }

    const totalAmount = services.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0,
    );
    const finalAmount = Math.max(0, parseFloat((totalAmount - (discount || 0)).toFixed(2)));

    const invoice = await Invoice.create({
      customerId: customer ? customer.id : null,
      guestCustomerName: customer ? null : (guestCustomerName || null),
      guestCustomerMobile: customer ? null : (guestCustomerMobile || null),
      totalAmount,
      discount: discount || 0,
      finalAmount,
      paymentMode,
      paymentStatus: paymentStatus || 'paid',
      notes,
      date,
      createdBy: req.user.id,
    });

    const serviceItems = services.map((item) => ({
      invoiceId: invoice.id,
      name: item.name,
      price: item.price,
      quantity: item.quantity || 1,
    }));
    await InvoiceServiceItem.bulkCreate(serviceItems);

    const deductionWarnings = [];
    const deductionPromises = services.map(async (item) => {
      try {
        const inventoryItem = await Inventory.findOne({
          where: sequelize.where(
            sequelize.fn('LOWER', sequelize.col('productName')),
            item.name.toLowerCase(),
          ),
        });

        if (inventoryItem) {
          const newQty = Math.max(0, inventoryItem.quantity - (item.quantity || 1));
          await inventoryItem.update({ quantity: newQty });

          if (newQty <= inventoryItem.lowStockThreshold) {
            const warn = `LOW STOCK ALERT: "${inventoryItem.productName}" → ${newQty} ${inventoryItem.unit} remaining`;
            logger.warn(warn);
            deductionWarnings.push(warn);
          }
        }
      } catch (err) {
        const warn = `Inventory deduction failed for "${item.name}": ${err.message}`;
        logger.error(warn);
        deductionWarnings.push(warn);
      }
    });

    await Promise.allSettled(deductionPromises);

    if (customer) {
      await CustomerServiceHistory.create({ customerId: customer.id, invoiceId: invoice.id });
    }

    if (staffId) {
      await Staff.increment(
        {
          totalServicesCompleted: services.length,
          totalRevenue: finalAmount,
        },
        { where: { id: staffId } },
      );
    }

    const populated = await Invoice.findByPk(invoice.id, {
      include: [
        { association: 'customer', attributes: ['name', 'mobile', 'membership'] },
      ],
    });

    const meta = deductionWarnings.length ? { warnings: deductionWarnings } : undefined;
    sendSuccess(res, 201, 'Invoice created successfully', { invoice: populated }, meta);
  } catch (error) {
    next(error);
  }
};

export const getInvoices = async (req, res, next) => {
  try {
    const { offset, limit, buildMeta } = getPagination(req.query);
    const fieldSelect = parseFieldSelect(req.query.select);

    const where = {};

    if (req.query.customerId) {where.customerId = req.query.customerId;}
    if (req.query.paymentMode) {where.paymentMode = req.query.paymentMode;}
    if (req.query.paymentStatus) {where.paymentStatus = req.query.paymentStatus;}

    if (req.query.startDate || req.query.endDate) {
      where.date = {};
      if (req.query.startDate) {where.date[Op.gte] = req.query.startDate;}
      if (req.query.endDate) {where.date[Op.lte] = req.query.endDate;}
    }

    const { count, rows } = await Invoice.findAndCountAll({
      where,
      attributes: fieldSelect || undefined,
      include: [
        { association: 'customer', attributes: ['name', 'mobile'] },
        { association: 'creator', attributes: ['name'] },
      ],
      offset,
      limit,
      order: [['date', 'DESC']],
    });

    sendSuccess(res, 200, 'Invoices fetched successfully', { invoices: rows }, buildMeta(count));
  } catch (error) {
    next(error);
  }
};

export const getInvoice = async (req, res, next) => {
  try {
    const invoice = await Invoice.findByPk(req.params.id, {
      include: [
        { association: 'customer', attributes: ['name', 'mobile', 'email', 'membership'] },
        { association: 'creator', attributes: ['name', 'email'] },
        { association: 'services', attributes: ['name', 'price', 'quantity'] },
      ],
    });

    if (!invoice) {return next(new AppError('Invoice not found', 404));}

    sendSuccess(res, 200, 'Invoice fetched successfully', { invoice });
  } catch (error) {
    next(error);
  }
};

export const updateInvoice = async (req, res, next) => {
  try {
    const invoice = await Invoice.findByPk(req.params.id);
    if (!invoice) {return next(new AppError('Invoice not found', 404));}

    const allowedFields = ['paymentMode', 'paymentStatus', 'notes', 'date'];
    const updates = {};
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    if (Object.keys(updates).length === 0) {
      return next(new AppError('No updatable fields provided. Allowed: paymentMode, paymentStatus, notes, date', 422));
    }

    await invoice.update(updates);

    const updated = await Invoice.findByPk(req.params.id, {
      include: [
        { association: 'customer', attributes: ['name', 'mobile', 'membership'] },
        { association: 'services', attributes: ['name', 'price', 'quantity'] },
      ],
    });

    sendSuccess(res, 200, 'Invoice updated successfully', { invoice: updated });
  } catch (error) {
    next(error);
  }
};

export const deleteInvoice = async (req, res, next) => {
  const t = await sequelize.transaction();
  try {
    const invoice = await Invoice.findByPk(req.params.id, { transaction: t });
    if (!invoice) {
      await t.rollback();
      return next(new AppError('Invoice not found', 404));
    }

    await InvoiceServiceItem.destroy({ where: { invoiceId: invoice.id }, transaction: t });
    await Payment.destroy({ where: { invoiceId: invoice.id }, transaction: t });
    await CustomerServiceHistory.destroy({ where: { invoiceId: invoice.id }, transaction: t });
    await invoice.destroy({ transaction: t });

    await t.commit();
    sendSuccess(res, 200, 'Invoice deleted successfully');
  } catch (error) {
    await t.rollback();
    next(error);
  }
};
