import { Op } from 'sequelize';
import { sequelize } from '../config/sequelize.js';
import Appointment from '../models/Appointment.model.js';
import Invoice from '../models/Invoice.model.js';
import Customer from '../models/Customer.model.js';
import { sendSuccess } from '../utils/apiResponse.js';

export const getDashboardSummary = async (req, res, next) => {
  try {
    const today = new Date().toISOString().split('T')[0];

    const [
      todayAppointments,
      todayRevenueResult,
      newCustomersToday,
      upcomingAppointments,
      statusBreakdown,
      paymentBreakdown,
      recentInvoices,
    ] = await Promise.all([
      Appointment.count({
        where: { bookingDate: today },
      }),
      Invoice.findOne({
        where: { date: today },
        attributes: [
          [sequelize.fn('COALESCE', sequelize.fn('SUM', sequelize.col('final_amount')), 0), 'totalRevenue'],
          [sequelize.fn('COUNT', sequelize.col('id')), 'invoiceCount'],
        ],
        raw: true,
      }),
      Customer.count({
        where: {
          createdAt: {
            [Op.gte]: new Date(today),
          },
        },
      }),
      Appointment.findAll({
        where: {
          bookingDate: { [Op.gte]: today },
          status: { [Op.ne]: 'cancelled' },
        },
        attributes: ['id', 'bookingDate', 'slotTime', 'status'],
        order: [['bookingDate', 'ASC'], ['slotTime', 'ASC']],
        limit: 10,
        raw: true,
      }),
      Appointment.findAll({
        where: { bookingDate: today },
        attributes: [
          'status',
          [sequelize.fn('COUNT', sequelize.col('id')), 'count'],
        ],
        group: ['status'],
        raw: true,
      }),
      Invoice.findAll({
        where: { date: today },
        attributes: [
          'paymentMode',
          [sequelize.fn('COUNT', sequelize.col('id')), 'count'],
          [sequelize.fn('COALESCE', sequelize.fn('SUM', sequelize.col('final_amount')), 0), 'total'],
        ],
        group: ['paymentMode'],
        raw: true,
      }),
      Invoice.findAll({
        where: { date: today },
        attributes: ['id', 'invoiceNumber', 'finalAmount', 'paymentMode', 'paymentStatus'],
        order: [['createdAt', 'DESC']],
        limit: 5,
        raw: true,
      }),
    ]);

    const statusMap = { scheduled: 0, completed: 0, cancelled: 0, 'no-show': 0 };
    statusBreakdown.forEach((s) => { statusMap[s.status] = parseInt(s.count, 10); });

    res.set('Cache-Control', 'public, max-age=30');
    sendSuccess(res, 200, 'Dashboard summary fetched successfully', {
      summary: {
        todayAppointments,
        todayRevenue: parseFloat(todayRevenueResult?.totalRevenue || 0),
        todayInvoices: parseInt(todayRevenueResult?.invoiceCount || 0, 10),
        newCustomersToday,
        statusBreakdown: statusMap,
        paymentBreakdown: paymentBreakdown.map((p) => ({
          mode: p.paymentMode,
          count: parseInt(p.count, 10),
          total: parseFloat(p.total),
        })),
        upcomingAppointments,
        recentInvoices,
      },
    });
  } catch (error) {
    next(error);
  }
};
