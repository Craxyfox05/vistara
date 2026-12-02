import { Op, QueryTypes } from 'sequelize';
import { sequelize } from '../config/sequelize.js';
import Appointment from '../models/Appointment.model.js';
import Customer from '../models/Customer.model.js';
import CustomerSubscription from '../models/CustomerSubscription.model.js';
import InvoiceServiceItem from '../models/InvoiceServiceItem.model.js';
import MembershipPlan from '../models/MembershipPlan.model.js';
import SubscriptionUsage from '../models/SubscriptionUsage.model.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { localTodayStr } from '../utils/dateUtils.js';

export const getDashboardSummary = async (req, res, next) => {
  try {
    const today = localTodayStr(); // 'YYYY-MM-DD'
    const todayStart = new Date(`${today}T00:00:00`);
    const todayEnd = new Date(`${today}T23:59:59.999`);

    // ─── 1. FETCH TODAY'S INVOICES & SERVICE ITEMS ───
    let invoiceRows = [];
    try {
      const rawInvoices = await sequelize.query(`
        SELECT 
          i.id,
          COALESCE(i.invoice_number, CONCAT('INV-', i.id)) AS id_display,
          COALESCE(c.name, i.guest_customer_name, 'Walk-In Guest') AS customer_name,
          COALESCE(c.mobile, i.guest_customer_mobile, '—') AS customer_mobile,
          i.notes,
          COALESCE(s.name, '—') AS staff_name,
          COALESCE(i.payment_mode, 'Cash') AS payment_mode,
          COALESCE(i.final_amount, i.total_amount, 0) AS final_amount,
          COALESCE(i.created_at, i.date, NOW()) AS created_time
        FROM invoices i
        LEFT JOIN customers c ON i.customer_id = c.id
        LEFT JOIN staff s ON i.staff_id = s.id
        WHERE (i.date = :today)
           OR (i.created_at >= :todayStart AND i.created_at <= :todayEnd)
           OR DATE(i.created_at) = :today
        ORDER BY i.id DESC
      `, {
        replacements: { today, todayStart, todayEnd },
        type: QueryTypes.SELECT,
      });

      // Fetch service item names for these invoices
      const invoiceIds = rawInvoices.map((inv) => inv.id);
      let serviceItemMap = {};

      if (invoiceIds.length > 0) {
        try {
          const items = await InvoiceServiceItem.findAll({
            where: {
              [Op.or]: [
                { invoiceId: invoiceIds },
                { invoice_id: invoiceIds },
              ],
            },
            attributes: ['invoiceId', 'name'],
          });

          items.forEach((item) => {
            const row = item.get ? item.get({ plain: true }) : item;
            const invId = row.invoiceId || row.invoice_id;
            if (invId) {
              if (!serviceItemMap[invId]) {
                serviceItemMap[invId] = [];
              }
              if (row.name) {
                serviceItemMap[invId].push(row.name);
              }
            }
          });
        } catch (itemErr) {
          console.warn('InvoiceServiceItem lookup notice:', itemErr.message);
        }
      }

      invoiceRows = rawInvoices.map((inv) => {
        const matchedItems = serviceItemMap[inv.id];
        let serviceDetail = matchedItems && matchedItems.length > 0 
          ? matchedItems.join(', ') 
          : null;

        if (!serviceDetail && inv.notes) {
          const rawNote = inv.notes.trim();
          if (!/^staff\s*:/i.test(rawNote)) {
            serviceDetail = rawNote;
          }
        }

        if (!serviceDetail) {
          serviceDetail = 'Spa Treatment';
        }

        return {
          id: inv.id_display || `INV-${inv.id}`,
          type: 'Invoice',
          customerName: inv.customer_name || 'Walk-In Guest',
          customerMobile: inv.customer_mobile || '—',
          details: serviceDetail,
          staffName: inv.staff_name || '—',
          paymentMode: inv.payment_mode || 'Cash',
          amount: parseFloat(Number(inv.final_amount || 0).toFixed(2)),
          isDeduction: false,
          time: inv.created_time ? new Date(inv.created_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—',
          createdAt: inv.created_time || new Date(),
        };
      });
    } catch (invErr) {
      console.error('Invoice query error:', invErr.message);
      invoiceRows = [];
    }

    // ─── 2. FETCH TODAY'S MEMBERSHIPS ───
    let membershipRows = [];
    try {
      // Use raw SQL to query amount_paid directly from the database table
      const rawSubscriptions = await sequelize.query(`
        SELECT 
          cs.id,
          cs.amount_paid,
          cs.price,
          cs.payment_method,
          cs.created_at,
          cs.start_date,
          cs.plan_name,
          COALESCE(c.name, 'Member') AS customer_name,
          COALESCE(c.mobile, '—') AS customer_mobile,
          p.name AS plan_template_name,
          p.price AS plan_template_price
        FROM customer_subscriptions cs
        LEFT JOIN customers c ON cs.customer_id = c.id
        LEFT JOIN membership_plans p ON cs.plan_id = p.id
        WHERE (cs.created_at >= :todayStart AND cs.created_at <= :todayEnd)
           OR DATE(cs.created_at) = :today
           OR cs.start_date = :today
        ORDER BY cs.id DESC
      `, {
        replacements: { today, todayStart, todayEnd },
        type: QueryTypes.SELECT,
      });

      membershipRows = rawSubscriptions.map((sub) => {
        // Look up the exact actual amount paid that was charged at sale
        const chargedAmount = Number(
          sub.amount_paid ?? 
          sub.price ?? 
          sub.plan_template_price ?? 
          0
        );

        return {
          id: `MEM-${sub.id}`,
          type: 'Membership',
          customerName: sub.customer_name || 'Member',
          customerMobile: sub.customer_mobile || '—',
          details: `Purchased: ${sub.plan_name || sub.plan_template_name || 'Membership Package'}`,
          staffName: '—',
          paymentMode: sub.payment_method || 'UPI',
          amount: parseFloat(chargedAmount.toFixed(2)),
          isDeduction: false,
          time: sub.created_at ? new Date(sub.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—',
          createdAt: sub.created_at || new Date(),
        };
      });
    } catch (subErr) {
      console.warn('Membership query error, falling back to model:', subErr.message);
      try {
        const todaySubs = await CustomerSubscription.findAll({
          where: {
            [Op.or]: [
              { createdAt: { [Op.gte]: todayStart, [Op.lte]: todayEnd } },
              sequelize.where(sequelize.fn('DATE', sequelize.col('CustomerSubscription.created_at')), today),
            ],
          },
          include: [
            { model: Customer, as: 'customer', attributes: ['name', 'mobile'], required: false },
            { model: MembershipPlan, as: 'plan', attributes: ['name', 'price'], required: false },
          ],
          order: [['id', 'DESC']],
        });

        membershipRows = todaySubs.map((sub) => {
          const item = sub.get ? sub.get({ plain: true }) : sub;
          const charged = Number(item.amountPaid ?? item.price ?? item.amount ?? item.plan?.price ?? 0);

          return {
            id: `MEM-${item.id}`,
            type: 'Membership',
            customerName: item.customer?.name || 'Member',
            customerMobile: item.customer?.mobile || '—',
            details: `Purchased: ${item.planName || item.plan?.name || 'Membership Package'}`,
            staffName: '—',
            paymentMode: item.paymentMethod || 'UPI',
            amount: parseFloat(charged.toFixed(2)),
            isDeduction: false,
            time: item.createdAt ? new Date(item.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—',
            createdAt: item.createdAt || new Date(),
          };
        });
      } catch (fallbackErr) {
        console.error('Membership fallback failed:', fallbackErr.message);
        membershipRows = [];
      }
    }

    // ─── 3. FETCH TODAY'S SESSION DEDUCTIONS ───
    let deductionRows = [];
    try {
      const rawDeductions = await sequelize.query(`
        SELECT 
          su.id,
          su.service_name,
          su.duration,
          su.consumed_on,
          su.authorized_by,
          COALESCE(su.created_at, su.consumed_on) AS created_time,
          COALESCE(c.name, 'Member') AS customer_name,
          COALESCE(c.mobile, '—') AS customer_mobile,
          COALESCE(p.name, 'Membership Plan') AS plan_name
        FROM subscription_usages su
        LEFT JOIN customer_subscriptions cs ON su.subscription_id = cs.id
        LEFT JOIN customers c ON cs.customer_id = c.id
        LEFT JOIN membership_plans p ON cs.plan_id = p.id
        WHERE su.consumed_on = :today
           OR (su.created_at >= :todayStart AND su.created_at <= :todayEnd)
           OR DATE(su.created_at) = :today
        ORDER BY su.id DESC
      `, {
        replacements: { today, todayStart, todayEnd },
        type: QueryTypes.SELECT,
      });

      const getSessionUnits = (durationStr) => {
        if (!durationStr) return 1.0;
        const match = String(durationStr).match(/\d+/);
        if (!match) return 1.0;
        const mins = parseInt(match[0], 10);
        if (mins === 30) return 0.5;
        if (mins === 60) return 1.0;
        if (mins === 90) return 1.5;
        return parseFloat((mins / 60).toFixed(1));
      };

      deductionRows = rawDeductions.map((item) => {
        const units = getSessionUnits(item.duration);
        return {
          id: `DED-${item.id}`,
          type: 'Session Deducted',
          customerName: item.customer_name,
          customerMobile: item.customer_mobile,
          details: `Deducted ${units} Session (${item.service_name}${item.duration ? ` - ${item.duration}` : ''})`,
          staffName: item.authorized_by || '—',
          paymentMode: 'Package Credit',
          amount: 0,
          isDeduction: true,
          time: item.created_time ? new Date(item.created_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—',
          createdAt: item.created_time || new Date(),
        };
      });
    } catch (dedErr) {
      console.warn('Subscription usages query error, trying model fallback:', dedErr.message);
      try {
        const todayUsages = await SubscriptionUsage.findAll({
          where: {
            [Op.or]: [
              { consumedOn: today },
              { createdAt: { [Op.gte]: todayStart, [Op.lte]: todayEnd } },
            ],
          },
          order: [['id', 'DESC']],
        });

        deductionRows = todayUsages.map((usage) => {
          const u = usage.get ? usage.get({ plain: true }) : usage;
          return {
            id: `DED-${u.id}`,
            type: 'Session Deducted',
            customerName: 'Member',
            customerMobile: '—',
            details: `Deducted Session (${u.serviceName || 'Treatment'})`,
            staffName: u.authorizedBy || '—',
            paymentMode: 'Package Credit',
            amount: 0,
            isDeduction: true,
            time: u.createdAt ? new Date(u.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—',
            createdAt: u.createdAt || new Date(),
          };
        });
      } catch (innerErr) {
        console.error('All deduction fetches failed:', innerErr.message);
        deductionRows = [];
      }
    }

    // ─── 4. MERGE & CALCULATE TOTALS ───
    const combinedSales = [...invoiceRows, ...membershipRows, ...deductionRows].sort(
      (a, b) => new Date(b.createdAt) - new Date(a.createdAt),
    );

    const todayInvoiceTotal = invoiceRows.reduce((sum, item) => sum + item.amount, 0);
    const todayMembershipTotal = membershipRows.reduce((sum, item) => sum + item.amount, 0);
    const todayTotalRev = parseFloat((todayInvoiceTotal + todayMembershipTotal).toFixed(2));

    const paymentMap = {};
    [...invoiceRows, ...membershipRows].forEach((r) => {
      const mode = r.paymentMode || 'Cash';
      if (!paymentMap[mode]) paymentMap[mode] = { count: 0, total: 0 };
      paymentMap[mode].count += 1;
      paymentMap[mode].total = parseFloat((paymentMap[mode].total + r.amount).toFixed(2));
    });

    const paymentBreakdown = Object.entries(paymentMap).map(([mode, data]) => ({
      mode,
      count: data.count,
      total: data.total,
    }));

    const todayAppointments = await Appointment.count({ where: { bookingDate: today } }).catch(() => 0);
    const newCustomersToday = await Customer.count({
      where: {
        createdAt: { [Op.gte]: todayStart, [Op.lte]: todayEnd },
      },
    }).catch(() => 0);

    res.set({
      'Cache-Control': 'no-store, no-cache, must-revalidate',
      'Pragma': 'no-cache',
      'Expires': '0',
    });

    return sendSuccess(res, 200, 'Dashboard summary fetched successfully', {
      summary: {
        todayAppointments,
        todayRevenue: todayTotalRev,
        weeklyRevenue: todayTotalRev,
        todayInvoices: invoiceRows.length,
        todayMemberships: membershipRows.length,
        todaySessionsDeducted: deductionRows.length,
        newCustomersToday,
        statusBreakdown: { scheduled: 0, completed: 0, cancelled: 0, 'no-show': 0 },
        paymentBreakdown,
        todayDailySales: combinedSales,
      },
    });
  } catch (error) {
    console.error('getDashboardSummary critical error:', error);
    next(error);
  }
};