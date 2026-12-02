import { Op } from 'sequelize';
import { sequelize } from '../config/sequelize.js';
import Invoice from '../models/Invoice.model.js';
import InvoiceServiceItem from '../models/InvoiceServiceItem.model.js';
import Appointment from '../models/Appointment.model.js';
import Staff from '../models/Staff.model.js';
import Service from '../models/Service.model.js';
import User from '../models/User.model.js';
import { sendSuccess } from '../utils/apiResponse.js';

const buildDateFilter = (startDate, endDate) => {
  const where = {};
  if (startDate || endDate) {
    where.date = {};
    if (startDate) {where.date[Op.gte] = startDate;}
    if (endDate) {where.date[Op.lte] = endDate;}
  }
  return where;
};

export const getSalesSummary = async (req, res, next) => {
  try {
    const dateWhere = buildDateFilter(req.query.startDate, req.query.endDate);

    const summary = await Invoice.findOne({
      where: dateWhere,
      attributes: [
        [sequelize.fn('COUNT', sequelize.col('id')), 'totalInvoices'],
        [sequelize.fn('COALESCE', sequelize.fn('SUM', sequelize.col('final_amount')), 0), 'totalRevenue'],
        [sequelize.fn('COALESCE', sequelize.fn('SUM', sequelize.col('discount')), 0), 'totalDiscount'],
        [sequelize.fn('COALESCE', sequelize.fn('AVG', sequelize.col('final_amount')), 0), 'avgOrderValue'],
      ],
      raw: true,
    });

    const paymentBreakdown = await Invoice.findAll({
      where: dateWhere,
      attributes: [
        'paymentMode',
        'createdBy',
        [sequelize.fn('COUNT', sequelize.col('Invoice.id')), 'count'],
        [sequelize.fn('COALESCE', sequelize.fn('SUM', sequelize.col('final_amount')), 0), 'total'],
      ],
      include: [{ model: User, as: 'creator', attributes: ['name'], required: false }],
      group: ['paymentMode', 'createdBy', 'creator.id'],
      order: [[sequelize.literal('total'), 'DESC']],
      raw: true,
    });

    res.set('Cache-Control', 'public, max-age=60');
    sendSuccess(res, 200, 'Sales summary fetched successfully', {
      summary: summary ? {
        totalInvoices: parseInt(summary.totalInvoices, 10) || 0,
        totalRevenue: parseFloat(summary.totalRevenue) || 0,
        totalDiscount: parseFloat(summary.totalDiscount) || 0,
        avgOrderValue: parseFloat(summary.avgOrderValue) || 0,
      } : { totalInvoices: 0, totalRevenue: 0, totalDiscount: 0, avgOrderValue: 0 },
      paymentBreakdown: paymentBreakdown.map((p) => ({
        mode: p.paymentMode,
        cashier: p['creator.name'] || null,
        count: parseInt(p.count, 10),
        total: parseFloat(p.total),
      })),
    });
  } catch (error) {
    next(error);
  }
};

export const getMonthlyRevenue = async (req, res, next) => {
  try {
    const year = parseInt(req.query.year, 10) || new Date().getFullYear();

    const monthlyRevenue = await Invoice.findAll({
      where: {
        date: {
          [Op.gte]: `${year}-01-01`,
          [Op.lte]: `${year}-12-31`,
        },
      },
      attributes: [
        [sequelize.fn('MONTH', sequelize.col('date')), 'month'],
        [sequelize.fn('COALESCE', sequelize.fn('SUM', sequelize.col('final_amount')), 0), 'revenue'],
        [sequelize.fn('COUNT', sequelize.col('id')), 'invoiceCount'],
      ],
      group: [sequelize.fn('MONTH', sequelize.col('date'))],
      order: [[sequelize.literal('month'), 'ASC']],
      raw: true,
    });

    res.set('Cache-Control', 'public, max-age=300');
    sendSuccess(res, 200, 'Monthly revenue fetched successfully', {
      year,
      monthlyRevenue: monthlyRevenue.map((m) => ({
        month: parseInt(m.month, 10),
        revenue: parseFloat(m.revenue),
        invoiceCount: parseInt(m.invoiceCount, 10),
      })),
    });
  } catch (error) {
    next(error);
  }
};

export const getTopServices = async (req, res, next) => {
  try {
    const dateWhere = buildDateFilter(req.query.startDate, req.query.endDate);
    const topN = Math.min(parseInt(req.query.limit, 10) || 10, 20);

    const hasDateFilter = Object.keys(dateWhere).length > 0;

    const invoiceInclude = {
      model: Invoice,
      as: 'invoice',
      attributes: [],
      required: true,
    };
    if (hasDateFilter) {
      invoiceInclude.where = dateWhere;
    }

    const topServices = await InvoiceServiceItem.findAll({
      include: [invoiceInclude],
      attributes: [
        'name',
        [sequelize.fn('COALESCE', sequelize.fn('SUM', sequelize.literal('price * quantity')), 0), 'totalRevenue'],
        [sequelize.fn('SUM', sequelize.col('quantity')), 'totalQuantity'],
        [sequelize.fn('COUNT', sequelize.col('InvoiceServiceItem.id')), 'count'],
      ],
      group: ['name'],
      order: [[sequelize.literal('totalRevenue'), 'DESC']],
      limit: topN,
      raw: true,
      subQuery: false,
    });

    res.set('Cache-Control', 'public, max-age=120');
    sendSuccess(res, 200, 'Top services fetched successfully', {
      topServices: topServices.map((s) => ({
        service: s.name,
        totalRevenue: parseFloat(s.totalRevenue),
        totalQuantity: parseInt(s.totalQuantity, 10),
        count: parseInt(s.count, 10),
      })),
    });
  } catch (error) {
    next(error);
  }
};

export const getStaffPerformance = async (req, res, next) => {
  try {
    const invoiceDateWhere = {};
    const appointmentDateWhere = {};
    if (req.query.startDate || req.query.endDate) {
      invoiceDateWhere.date = {};
      appointmentDateWhere.bookingDate = {};
      if (req.query.startDate) {
        invoiceDateWhere.date[Op.gte] = req.query.startDate;
        appointmentDateWhere.bookingDate[Op.gte] = req.query.startDate;
      }
      if (req.query.endDate) {
        invoiceDateWhere.date[Op.lte] = req.query.endDate;
        appointmentDateWhere.bookingDate[Op.lte] = req.query.endDate;
      }
    }

    const hasInvoiceFilter = Object.keys(invoiceDateWhere).length > 0;

    const staffList = await Staff.findAll({
      where: { isActive: true },
      attributes: ['id', 'name', 'role', 'commission', 'averageRating', 'userId'],
    });

    const staffUserIds = staffList.map((s) => s.userId).filter(Boolean);
    const staffIdSet = new Set(staffList.map((s) => s.id));

    const [apptStats, invoiceStats] = await Promise.all([
      Appointment.findAll({
        where: { status: 'completed', staffId: { [Op.in]: [...staffIdSet] }, ...appointmentDateWhere },
        attributes: [
          'staffId',
          [sequelize.fn('COUNT', sequelize.col('id')), 'completedAppointments'],
        ],
        group: ['staffId'],
        raw: true,
      }),
      staffUserIds.length > 0
        ? Invoice.findAll({
            where: { createdBy: { [Op.in]: staffUserIds }, ...(hasInvoiceFilter ? invoiceDateWhere : {}) },
            attributes: [
              'createdBy',
              [sequelize.fn('COUNT', sequelize.col('id')), 'invoiceCount'],
              [sequelize.fn('COALESCE', sequelize.fn('SUM', sequelize.col('final_amount')), 0), 'revenue'],
            ],
            group: ['createdBy'],
            raw: true,
          })
        : [],
    ]);

    const apptMap = {};
    apptStats.forEach((s) => {
      apptMap[s.staffId] = parseInt(s.completedAppointments, 10);
    });

    const userIdToStaffId = {};
    staffList.forEach((s) => {
      userIdToStaffId[s.userId] = s.id;
    });

    const categoryServiceRows = await Service.findAll({
      attributes: ['serviceName', 'category'],
      raw: true,
    });
    const categoryByName = {};
    categoryServiceRows.forEach((s) => {
      if (s.category) {
        categoryByName[s.serviceName] = s.category;
      }
    });

    const staffCategoryMap = {};
    if (staffUserIds.length > 0 && Object.keys(categoryByName).length > 0) {
      const itemInclude = {
        model: Invoice,
        as: 'invoice',
        attributes: ['createdBy'],
        required: true,
      };
      if (hasInvoiceFilter) {
        itemInclude.where = invoiceDateWhere;
      }
      const itemRows = await InvoiceServiceItem.findAll({
        include: [itemInclude],
        attributes: ['name'],
        raw: true,
      });
      itemRows.forEach((r) => {
        const staffId = userIdToStaffId[r['invoice.createdBy']];
        if (!staffId) {
          return;
        }
        const category = categoryByName[r.name];
        if (category) {
          (staffCategoryMap[staffId] = staffCategoryMap[staffId] || new Set()).add(category);
        }
      });
    }

    const invoiceMap = {};
    invoiceStats.forEach((inv) => {
      const staffId = userIdToStaffId[inv.createdBy];
      if (staffId) {
        invoiceMap[staffId] = {
          invoiceCount: parseInt(inv.invoiceCount, 10),
          revenue: parseFloat(inv.revenue),
        };
      }
    });

    const result = staffList
      .map((s) => {
        const plain = s.toJSON();
        const inv = invoiceMap[plain.id];
        return {
          id: plain.id,
          name: plain.name,
          role: plain.role,
          commission: plain.commission,
          averageRating: plain.averageRating,
          completedAppointments: apptMap[plain.id] || 0,
          totalRevenue: inv ? inv.revenue : 0,
          invoiceCount: inv ? inv.invoiceCount : 0,
          categories: staffCategoryMap[plain.id] ? [...staffCategoryMap[plain.id]] : [],
        };
      })
      .sort((a, b) => b.totalRevenue - a.totalRevenue);

    res.set('Cache-Control', 'public, max-age=60');
    sendSuccess(res, 200, 'Staff performance fetched successfully', { staff: result });
  } catch (error) {
    next(error);
  }
};
