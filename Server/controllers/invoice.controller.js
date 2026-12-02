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
  const t = await sequelize.transaction();
  try {
    const { 
      customerId, 
      services = [], 
      discount, 
      paymentMode, 
      paymentMethod,
      paymentStatus, 
      notes, 
      date, 
      staffId, 
      receiverId,
      guestCustomerName, 
      guestCustomerMobile,
      customerName,
      customerMobile
    } = req.body;

    // Validate line items
    if (!Array.isArray(services) || services.length === 0) {
      await t.rollback();
      return next(new AppError('At least one service is required to generate an invoice', 400));
    }

    let customer = null;
    if (customerId) {
      customer = await Customer.findByPk(customerId, { transaction: t });
      if (!customer) {
        await t.rollback();
        return next(new AppError('Customer not found', 404));
      }
      if (!customer.isActive) {
        await t.rollback();
        return next(new AppError('Cannot create invoice for deactivated customer', 400));
      }
    }

    // Resolve staff ID from any parameter variant
    const resolvedStaffId = staffId || receiverId || req.body.staff_id || null;
    const resolvedStaffInt = resolvedStaffId ? parseInt(resolvedStaffId, 10) : null;

    // Calculate amounts safely
    const totalAmount = services.reduce(
      (sum, item) => sum + (Number(item.price) || 0) * (Number(item.quantity) || 1),
      0,
    );
    const finalAmount = Math.max(0, parseFloat((totalAmount - (Number(discount) || 0)).toFixed(2)));

    // Create Invoice within transaction
    const invoice = await Invoice.create({
      customerId: customer ? customer.id : null,
      staffId: resolvedStaffInt,
      guestCustomerName: customer ? null : (guestCustomerName || customerName || 'Walk-In Guest'),
      guestCustomerMobile: customer ? null : (guestCustomerMobile || customerMobile || null),
      totalAmount,
      discount: Number(discount) || 0,
      finalAmount,
      paymentMode: paymentMode || paymentMethod || 'Cash',
      paymentStatus: paymentStatus || 'paid',
      notes: notes || (resolvedStaffInt ? `Assigned Staff ID: ${resolvedStaffInt}` : null),
      date: date || new Date().toISOString().split('T')[0],
      createdBy: req.user?.id || null,
    }, { transaction: t });

    // Insert service line items
    const serviceItems = services.map((item) => ({
      invoiceId: invoice.id,
      name: item.name || item.serviceName || 'Standard Service',
      price: Number(item.price) || 0,
      quantity: Number(item.quantity) || 1,
    }));
    await InvoiceServiceItem.bulkCreate(serviceItems, { transaction: t });

    // Handle Customer Service History if registered member
    if (customer) {
      await CustomerServiceHistory.create(
        { customerId: customer.id, invoiceId: invoice.id },
        { transaction: t }
      );
    }

    // Update staff revenue performance if assigned
    if (resolvedStaffInt) {
      await Staff.increment(
        {
          totalServicesCompleted: services.length,
          totalRevenue: finalAmount,
        },
        { where: { id: resolvedStaffInt }, transaction: t },
      ).catch((err) => logger.warn(`Staff stats increment skipped: ${err.message}`));
    }

    // Commit primary invoice transaction
    await t.commit();

    // Deduct inventory items asynchronously without blocking invoice return
    const deductionWarnings = [];
    const deductionPromises = services.map(async (item) => {
      try {
        const itemName = item.name || item.serviceName;
        if (!itemName) return;
        const inventoryItem = await Inventory.findOne({
          where: sequelize.where(
            sequelize.fn('LOWER', sequelize.col('productName')),
            itemName.toLowerCase(),
          ),
        });

        if (inventoryItem) {
          const newQty = Math.max(0, inventoryItem.quantity - (Number(item.quantity) || 1));
          await inventoryItem.update({ quantity: newQty });

          if (newQty <= inventoryItem.lowStockThreshold) {
            const warn = `LOW STOCK ALERT: "${inventoryItem.productName}" → ${newQty} ${inventoryItem.unit} remaining`;
            logger.warn(warn);
            deductionWarnings.push(warn);
          }
        }
      } catch (err) {
        deductionWarnings.push(`Inventory deduction skipped for "${item.name}": ${err.message}`);
      }
    });
    await Promise.allSettled(deductionPromises);

    // Fetch the populated invoice with LEFT OUTER JOINs (required: false)
    const populated = await Invoice.findByPk(invoice.id, {
      include: [
        { association: 'customer', attributes: ['name', 'mobile', 'membership'], required: false },
        { association: 'staff', attributes: ['id', 'name', 'role'], required: false },
        { association: 'services', attributes: ['name', 'price', 'quantity'], required: false },
      ],
    });

    const meta = deductionWarnings.length ? { warnings: deductionWarnings } : undefined;
    sendSuccess(res, 201, 'Invoice created successfully', { invoice: populated || invoice }, meta);
  } catch (error) {
    if (!t.finished) {
      await t.rollback();
    }
    logger.error(`Create Invoice Error: ${error.message}`);
    next(error);
  }
};

export const getInvoices = async (req, res, next) => {
  try {
    const { offset, limit, buildMeta } = getPagination(req.query);
    const fieldSelect = parseFieldSelect(req.query.select);

    const where = {};

    if (req.query.customerId) { where.customerId = req.query.customerId; }
    if (req.query.staffId) { where.staffId = req.query.staffId; }
    if (req.query.paymentMode) { where.paymentMode = req.query.paymentMode; }
    if (req.query.paymentStatus) { where.paymentStatus = req.query.paymentStatus; }

    if (req.query.startDate || req.query.endDate) {
      where.date = {};
      if (req.query.startDate) { where.date[Op.gte] = req.query.startDate; }
      if (req.query.endDate) { where.date[Op.lte] = req.query.endDate; }
    }

    // Include 'services' (required: false) so items are available in payment history
    const { count, rows } = await Invoice.findAndCountAll({
      where,
      attributes: fieldSelect || undefined,
      include: [
        { association: 'customer', attributes: ['name', 'mobile'], required: false },
        { association: 'creator', attributes: ['name'], required: false },
        { association: 'staff', attributes: ['id', 'name', 'role'], required: false },
        { association: 'services', attributes: ['name', 'price', 'quantity'], required: false },
      ],
      distinct: true, // Prevents duplicate count when joining one-to-many services
      offset,
      limit,
      order: [['date', 'DESC'], ['id', 'DESC']],
    });

    // Map rows so that serviceNames is guaranteed as a convenient string
    const formattedInvoices = rows.map((inv) => {
      const plain = inv.toJSON ? inv.toJSON() : { ...inv };
      const items = plain.services || [];
      const serviceNames = items.length > 0 
        ? items.map((i) => i.name).filter(Boolean).join(', ') 
        : 'Spa Service';

      return {
        ...plain,
        serviceNames,
        serviceName: serviceNames,
        items,
      };
    });

    sendSuccess(res, 200, 'Invoices fetched successfully', { invoices: formattedInvoices }, buildMeta(count));
  } catch (error) {
    logger.error(`Get Invoices Error: ${error.message}`);
    next(error);
  }
};

export const getInvoice = async (req, res, next) => {
  try {
    const invoice = await Invoice.findByPk(req.params.id, {
      include: [
        { association: 'customer', attributes: ['name', 'mobile', 'email', 'membership'], required: false },
        { association: 'creator', attributes: ['name', 'email'], required: false },
        { association: 'staff', attributes: ['id', 'name', 'role'], required: false },
        { association: 'services', attributes: ['name', 'price', 'quantity'], required: false },
      ],
    });

    if (!invoice) { return next(new AppError('Invoice not found', 404)); }

    sendSuccess(res, 200, 'Invoice fetched successfully', { invoice });
  } catch (error) {
    next(error);
  }
};

export const updateInvoice = async (req, res, next) => {
  try {
    const invoice = await Invoice.findByPk(req.params.id);
    if (!invoice) { return next(new AppError('Invoice not found', 404)); }

    const allowedFields = ['paymentMode', 'paymentStatus', 'notes', 'date', 'staffId'];
    const updates = {};
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    if (Object.keys(updates).length === 0) {
      return next(new AppError('No updatable fields provided. Allowed: paymentMode, paymentStatus, notes, date, staffId', 422));
    }

    await invoice.update(updates);

    const updated = await Invoice.findByPk(req.params.id, {
      include: [
        { association: 'customer', attributes: ['name', 'mobile', 'membership'], required: false },
        { association: 'staff', attributes: ['id', 'name', 'role'], required: false },
        { association: 'services', attributes: ['name', 'price', 'quantity'], required: false },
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
    if (!t.finished) {
      await t.rollback();
    }
    next(error);
  }
};