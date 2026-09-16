import { Op } from 'sequelize';
import { sequelize } from '../config/sequelize.js';
import Appointment from '../models/Appointment.model.js';
import Invoice from '../models/Invoice.model.js';
import Customer from '../models/Customer.model.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { localTodayStr } from '../utils/dateUtils.js';

export const getDashboardSummary = async (req, res, next) => {
  try {
    const today = localTodayStr();

    const now = new Date();
    const dayOfWeek = now.getDay(); // 0 = Sunday
    const weekStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1));
    const weekStartStr = `${weekStart.getFullYear()}-${String(weekStart.getMonth() + 1).padStart(2, '0')}-${String(weekStart.getDate()).padStart(2, '0')}`;
    const weekEnd = new Date(weekStart.getFullYear(), weekStart.getMonth(), weekStart.getDate() + 6);
    const weekEndStr = `${weekEnd.getFullYear()}-${String(weekEnd.getMonth() + 1).padStart(2, '0')}-${String(weekEnd.getDate()).padStart(2, '0')}`;

    const [
      todayAppointments,
      todayRevenueResult,
      weeklyRevenueResult,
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
        where: { date: today, paymentStatus: 'paid' },
        attributes: [
          [sequelize.fn('COALESCE', sequelize.fn('SUM', sequelize.col('final_amount')), 0), 'totalRevenue'],
          [sequelize.fn('COUNT', sequelize.col('id')), 'invoiceCount'],
        ],
        raw: true,
      }),
      Invoice.findOne({
        where: { date: { [Op.gte]: weekStartStr, [Op.lte]: weekEndStr }, paymentStatus: 'paid' },
        attributes: [
          [sequelize.fn('COALESCE', sequelize.fn('SUM', sequelize.col('final_amount')), 0), 'totalRevenue'],
          [sequelize.fn('COUNT', sequelize.col('id')), 'invoiceCount'],
        ],
        raw: true,
      }),
      Customer.count({
        where: {
          createdAt: {
            [Op.gte]: new Date(`${today}T00:00:00`),
          },
        },
      }),
      Appointment.findAll({
        where: {
          bookingDate: { [Op.gte]: today },
          status: { [Op.ne]: 'cancelled' },
        },
        include: [
          { association: 'customer', attributes: ['name', 'mobile'] },
        ],
        attributes: ['id', 'bookingDate', 'slotTime', 'status'],
        order: [['bookingDate', 'ASC'], ['slotTime', 'ASC']],
        limit: 10,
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

    const displayAppointments = todayAppointments;
    const displayRevenue = parseFloat(todayRevenueResult?.totalRevenue || 0);
    const displayWeeklyRevenue = parseFloat(weeklyRevenueResult?.totalRevenue || 0);
    const displayNewCustomers = newCustomersToday;
    const displayStatusBreakdown = statusBreakdown;
    const displayPaymentBreakdown = paymentBreakdown;
    const displayRecentInvoices = recentInvoices;
    const displayUpcomingAppointments = upcomingAppointments;

    // NOTE: No fallback to the "last busy day" — the dashboard must reflect
    // TODAY's real values. When there are no bookings/sales today the cards
    // correctly show 0 (an empty day is not yesterday's data).

    const statusMap = { scheduled: 0, completed: 0, cancelled: 0, 'no-show': 0 };
    displayStatusBreakdown.forEach((s) => { statusMap[s.status] = parseInt(s.count, 10); });

    res.set('Cache-Control', 'public, max-age=30');
    sendSuccess(res, 200, 'Dashboard summary fetched successfully', {
      summary: {
        todayAppointments: displayAppointments,
        todayRevenue: displayRevenue,
        weeklyRevenue: displayWeeklyRevenue,
        todayInvoices: displayRecentInvoices.length,
        newCustomersToday: displayNewCustomers,
        statusBreakdown: statusMap,
        paymentBreakdown: displayPaymentBreakdown.map((p) => ({
          mode: p.paymentMode,
          count: parseInt(p.count, 10),
          total: parseFloat(p.total),
        })),
        upcomingAppointments: displayUpcomingAppointments.map((a) => {
          const date = new Date(`${a.bookingDate}T00:00:00`);
          const dateStr = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
          const [h, m] = a.slotTime.split(':');
          const hour = parseInt(h, 10);
          const period = hour >= 12 ? 'PM' : 'AM';
          const hour12 = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
          const timeStr = `${String(hour12).padStart(2, '0')}:${m} ${period}`;
          return {
            id: a.id,
            name: a.customer?.name || '—',
            phone: a.customer?.mobile || '—',
            date: `${dateStr} — ${timeStr}`,
            status: a.status.charAt(0).toUpperCase() + a.status.slice(1),
          };
        }),
        recentInvoices: displayRecentInvoices,
      },
    });
  } catch (error) {
    next(error);
  }
};
