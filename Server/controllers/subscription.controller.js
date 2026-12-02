import { Op } from 'sequelize';
import { sequelize } from '../config/sequelize.js';
import CustomerSubscription from '../models/CustomerSubscription.model.js';
import SubscriptionUsage from '../models/SubscriptionUsage.model.js';
import MembershipPlan from '../models/MembershipPlan.model.js';
import Customer from '../models/Customer.model.js';
import CustomerServiceHistory from '../models/CustomerServiceHistory.model.js';
import AppError from '../utils/AppError.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { getPagination } from '../utils/paginate.js';
import { deductSession } from '../utils/membershipRules.js';
import { localTodayStr } from '../utils/dateUtils.js';

const todayStr = localTodayStr;

const toSubscriptionView = (sub) => {
  const s = sub.toJSON ? sub.toJSON() : { ...sub };
  const total = parseFloat(Number(s.sessionsTotal ?? s.sessions_total ?? 0).toFixed(1));
  const used = parseFloat(Number(s.sessionsUsed ?? s.sessions_used ?? 0).toFixed(1));

  s.sessionsTotal = total;
  s.sessionsUsed = used;
  s.sessionsLeft = total === 0 ? null : parseFloat(Math.max(0, total - used).toFixed(1));

  const amountVal = Number(s.amountPaid ?? s.price ?? s.amount ?? s.plan?.price ?? 0);
  s.amountPaid = amountVal;
  s.price = amountVal;
  s.amount = amountVal;

  return s;
};

export const getSubscriptions = async (req, res, next) => {
  try {
    const { offset, limit, buildMeta } = getPagination(req.query);

    const where = { isActive: true };
    if (req.query.customerId) {
      where.customerId = req.query.customerId;
    }
    if (req.query.status) {
      where.status = req.query.status;
    }

    const { count, rows } = await CustomerSubscription.findAndCountAll({
      where,
      include: [
        { model: Customer, as: 'customer', attributes: ['id', 'name', 'mobile'] },
        { model: MembershipPlan, as: 'plan', attributes: ['id', 'name', 'price'] },
      ],
      offset,
      limit,
      order: [['createdAt', 'DESC']],
    });

    sendSuccess(res, 200, 'Subscriptions fetched successfully', {
      subscriptions: rows.map(toSubscriptionView),
    }, buildMeta(count));
  } catch (error) {
    next(error);
  }
};

export const getSubscription = async (req, res, next) => {
  try {
    const subId = req.params.id;

    const subRows = await sequelize.query(`
      SELECT 
        cs.id,
        cs.customer_id,
        cs.plan_id,
        cs.plan_name,
        cs.start_date,
        cs.end_date,
        cs.amount_paid,
        cs.payment_method,
        COALESCE(cs.sessions_total, 0) AS sessions_total,
        COALESCE(cs.sessions_used, 0) AS sessions_used,
        cs.status,
        cs.is_active,
        cs.created_at,
        c.name AS customer_name,
        c.mobile AS customer_mobile,
        p.name AS membership_plan_name,
        p.price AS membership_plan_price
      FROM customer_subscriptions cs
      LEFT JOIN customers c ON cs.customer_id = c.id
      LEFT JOIN membership_plans p ON cs.plan_id = p.id
      WHERE cs.id = :subId
      LIMIT 1
    `, {
      replacements: { subId },
      type: sequelize.QueryTypes.SELECT,
    });

    if (!subRows || subRows.length === 0) {
      return next(new AppError('Subscription not found', 404));
    }

    const row = subRows[0];
    const total = parseFloat(Number(row.sessions_total || 0).toFixed(1));
    const amountVal = Number(row.amount_paid || 0);

    let rawUsages = [];
    try {
      rawUsages = await sequelize.query(`
        SELECT 
          id,
          service_name,
          duration,
          consumed_on,
          authorized_by,
          created_at
        FROM subscription_usages
        WHERE subscription_id = :subId
        ORDER BY consumed_on DESC, id DESC
      `, {
        replacements: { subId },
        type: sequelize.QueryTypes.SELECT,
      });
    } catch (sqlErr) {
      console.warn('Subscription usages query notice:', sqlErr.message);
      rawUsages = [];
    }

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

    const totalUnitsFromHistory = rawUsages.reduce(
      (sum, item) => sum + getSessionUnits(item.duration),
      0
    );

    const actualUsed = parseFloat(Math.max(
      Number(row.sessions_used || 0),
      totalUnitsFromHistory
    ).toFixed(1));

    const remaining = total === 0 ? null : parseFloat(Math.max(0, total - actualUsed).toFixed(1));

    if (actualUsed !== Number(row.sessions_used)) {
      sequelize.query(
        `UPDATE customer_subscriptions SET sessions_used = :actualUsed WHERE id = :subId`,
        { replacements: { actualUsed, subId } }
      ).catch(() => {});
    }

    const formattedUsageHistory = rawUsages.map((u) => ({
      id: u.id,
      date: u.consumed_on || (u.created_at ? String(u.created_at).slice(0, 10) : '—'),
      activity: u.service_name || 'Spa Service',
      duration: u.duration || '30 mins',
      sessionsDeducted: getSessionUnits(u.duration),
      staff: u.authorized_by || 'Staff',
    }));

    const subscription = {
      id: row.id,
      customerId: row.customer_id,
      planId: row.plan_id,
      planName: row.plan_name || row.membership_plan_name || 'Membership Plan',
      startDate: row.start_date,
      endDate: row.end_date,
      amountPaid: amountVal,
      price: amountVal,
      amount: amountVal,
      paymentMethod: row.payment_method || 'Card',
      sessionsTotal: total,
      sessionsUsed: actualUsed,
      sessionsLeft: remaining,
      status: total > 0 && remaining === 0 ? 'Exhausted' : row.status,
      isActive: Boolean(row.is_active),
      createdAt: row.created_at,
      customer: {
        id: row.customer_id,
        name: row.customer_name || 'Customer',
        mobile: row.customer_mobile || '—',
      },
      plan: {
        id: row.plan_id,
        name: row.membership_plan_name || row.plan_name,
        price: Number(row.membership_plan_price || amountVal),
      },
      usageHistory: formattedUsageHistory,
    };

    sendSuccess(res, 200, 'Subscription fetched successfully', { subscription });
  } catch (error) {
    console.error('getSubscription error:', error);
    next(error);
  }
};

export const createSubscription = async (req, res, next) => {
  let transaction;
  try {
    transaction = await sequelize.transaction();
    const body = { ...req.body };

    let customer = null;
    if (body.customerId) {
      customer = await Customer.findByPk(body.customerId, { transaction });
      if (!customer || !customer.isActive) {
        await transaction.rollback();
        return next(new AppError('Customer not found', 404));
      }
    } else if (body.customerMobile && body.customerName) {
      const cleanMobile = String(body.customerMobile).trim();
      const cleanName = String(body.customerName).trim();
      const cleanEmail = body.customerEmail ? String(body.customerEmail).trim() : null;

      customer = await Customer.findOne({
        where: { mobile: cleanMobile },
        transaction,
      });

      if (!customer) {
        customer = await Customer.create({
          name: cleanName,
          mobile: cleanMobile,
          email: cleanEmail,
          isActive: true,
        }, { transaction });
      }
      body.customerId = customer.id;
    } else {
      await transaction.rollback();
      return next(new AppError('Please provide customerId or customerName and customerMobile', 400));
    }

    const chosenPlanName = (body.planName || body.membershipName || 'Standard Membership').trim();
    let plan = null;

    if (body.planId) {
      plan = await MembershipPlan.findByPk(body.planId, { transaction });
    }

    if (!plan) {
      plan = await MembershipPlan.findOne({
        where: { name: chosenPlanName },
        transaction,
      });
    }

    if (!plan) {
      plan = await MembershipPlan.findOne({
        where: { isActive: true },
        transaction,
      });
    }

    body.planId = plan ? plan.id : null;
    body.planName = chosenPlanName;

    const isUnlimited = Boolean(
      body.isUnlimitedSessions ||
      String(body.sessionRule).toLowerCase() === 'unlimited'
    );

    if (isUnlimited) {
      body.sessionsTotal = 0;
    } else if (body.sessionsTotal !== undefined && body.sessionsTotal !== null) {
      body.sessionsTotal = parseFloat(Number(body.sessionsTotal).toFixed(1));
    } else if (body.sessions !== undefined && body.sessions !== null) {
      body.sessionsTotal = parseFloat(Number(body.sessions).toFixed(1));
    } else if (plan && plan.sessionsCount !== undefined) {
      body.sessionsTotal = String(plan.sessionRule).toLowerCase() === 'unlimited' ? 0 : parseFloat(Number(plan.sessionsCount).toFixed(1));
    } else {
      body.sessionsTotal = 10.0;
    }

    body.sessionsUsed = 0.0;

    const today = todayStr();
    body.startDate = body.startDate ? String(body.startDate).slice(0, 10) : today;

    if (!body.endDate) {
      if (body.expiryDate) {
        body.endDate = String(body.expiryDate).slice(0, 10);
      } else {
        let start = new Date(`${body.startDate}T00:00:00`);
        if (Number.isNaN(start.getTime())) {
          start = new Date();
        }

        const durationMonths = Number(body.durationMonths) || (plan?.validityValue && plan?.validityUnit === 'Months' ? Number(plan.validityValue) : 1);
        start.setMonth(start.getMonth() + durationMonths);
        body.endDate = `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, '0')}-${String(start.getDate()).padStart(2, '0')}`;
      }
    }

    body.status = 'Active';
    const cleanAmount = Number(body.amountPaid !== undefined ? body.amountPaid : (body.price || 0));
    body.paymentMethod = body.paymentMethod || 'Card';

    const subscription = await CustomerSubscription.create({
      customerId: customer.id,
      planId: body.planId,
      planName: body.planName,
      startDate: body.startDate,
      endDate: body.endDate,
      sessionsTotal: body.sessionsTotal,
      sessionsUsed: 0.0,
      amountPaid: cleanAmount,
      price: cleanAmount,
      paymentMethod: body.paymentMethod,
      status: body.status,
      isActive: true,
    }, { transaction });

    try {
      const sessionLabel = body.sessionsTotal === 0 ? 'Unlimited' : `${body.sessionsTotal} sessions`;
      await CustomerServiceHistory.create({
        customerId: customer.id,
        serviceDate: body.startDate,
        notes: `Direct Membership Sold: ${body.planName} (${sessionLabel}, Valid until ${body.endDate || 'Unlimited'})`,
        amountPaid: cleanAmount,
        paymentStatus: 'paid',
      }, { transaction });
    } catch (historyErr) {
      console.warn('CustomerServiceHistory log skipped:', historyErr.message);
    }

    await transaction.commit();

    return sendSuccess(res, 201, 'Subscription created successfully', {
      subscription: toSubscriptionView(subscription),
      customer: {
        id: customer.id,
        name: customer.name,
        mobile: customer.mobile,
      },
    });
  } catch (error) {
    if (transaction) {
      try {
        await transaction.rollback();
      } catch (rollbackErr) {
        console.error('Rollback error:', rollbackErr);
      }
    }
    console.error('[createSubscription Error Detail]:', error);
    next(error);
  }
};

export const useSubscription = async (req, res, next) => {
  try {
    const result = await deductSession(req.params.id, {
      appointmentId: req.body.appointmentId,
      serviceName: req.body.serviceName,
      duration: req.body.duration,
      sessionsConsumed: Number(req.body.sessionsConsumed || req.body.unitsDeducted || 1),
      authorizedBy: req.body.staffName || req.body.staff || req.user?.name,
    });

    if (!result.deducted) {
      if (result.reason === 'subscription_not_found') {
        return next(new AppError('Subscription not found', 404));
      }
      if (result.reason === 'cancelled') {
        return next(new AppError('Subscription has been cancelled', 400));
      }
      if (result.reason === 'no_sessions') {
        return next(new AppError('No sessions remaining on this membership', 400));
      }
      if (result.reason === 'not_enough') {
        return next(new AppError('Not enough sessions remaining on this membership', 400));
      }
      if (result.reason === 'already_deducted') {
        return sendSuccess(res, 200, 'Session already deducted for this appointment', {
          usage: result.usage,
          subscription: toSubscriptionView(result.subscription),
          status: result.subscription.status,
        });
      }
      return next(new AppError('Session could not be deducted', 400));
    }

    sendSuccess(res, 200, 'Session deducted successfully', {
      usage: result.usage,
      subscription: toSubscriptionView(result.subscription),
      status: result.subscription.status,
    });
  } catch (error) {
    next(error);
  }
};

export const cancelSubscription = async (req, res, next) => {
  try {
    const subscription = await CustomerSubscription.findByPk(req.params.id);
    if (!subscription || !subscription.isActive) {
      return next(new AppError('Subscription not found', 404));
    }

    await subscription.update({ status: 'Cancelled' });
    sendSuccess(res, 200, 'Subscription cancelled successfully', { subscription: toSubscriptionView(subscription) });
  } catch (error) {
    next(error);
  }
};

export const getMembershipReports = async (req, res, next) => {
  try {
    const now = new Date();
    const today = todayStr();
    const in30Days = new Date();
    in30Days.setDate(in30Days.getDate() + 30);
    const in30DaysStr = `${in30Days.getFullYear()}-${String(in30Days.getMonth() + 1).padStart(2, '0')}-${String(in30Days.getDate()).padStart(2, '0')}`;

    const monthStart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;

    const [activeMemberships, revenueResult, expiringRows, exhaustedRows] = await Promise.all([
      CustomerSubscription.count({
        where: { status: 'Active', isActive: true },
      }),
      CustomerSubscription.findOne({
        where: { startDate: { [Op.gte]: monthStart }, isActive: true },
        attributes: [[sequelize.fn('COALESCE', sequelize.fn('SUM', sequelize.col('amount_paid')), 0), 'revenue']],
        raw: true,
      }),
      CustomerSubscription.findAll({
        where: {
          status: 'Active',
          isActive: true,
          endDate: { [Op.gte]: today, [Op.lte]: in30DaysStr },
        },
        include: [{ model: Customer, as: 'customer', attributes: ['id', 'name', 'mobile'] }],
        order: [['endDate', 'ASC']],
      }),
      CustomerSubscription.findAll({
        where: {
          status: 'Active',
          isActive: true,
        },
        include: [{ model: Customer, as: 'customer', attributes: ['id', 'name', 'mobile'] }],
      }),
    ]);

    const exhaustedNotExpired = exhaustedRows.filter((s) => {
      const total = parseFloat(Number(s.sessionsTotal ?? 0).toFixed(1));
      if (total <= 0) return false;
      const expired = s.endDate && s.endDate < today;
      return parseFloat(Number(s.sessionsUsed ?? 0).toFixed(1)) >= total && !expired;
    }).length;

    const revenue = revenueResult?.revenue ? parseFloat(revenueResult.revenue) : 0;

    sendSuccess(res, 200, 'Membership reports fetched successfully', {
      activeMemberships,
      revenueThisMonth: revenue,
      expiring30Days: expiringRows.length,
      exhaustedNotExpired,
      expiringSoonList: expiringRows.map((s) => {
        const plain = s.toJSON();
        return {
          id: plain.id,
          customer: plain.customer?.name || 'Unknown',
          plan: plain.planName,
          expires: plain.endDate,
        };
      }),
    });
  } catch (error) {
    next(error);
  }
};