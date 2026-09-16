import { Op } from 'sequelize';
import { sequelize } from '../config/sequelize.js';
import CustomerSubscription from '../models/CustomerSubscription.model.js';
import SubscriptionUsage from '../models/SubscriptionUsage.model.js';
import MembershipPlan from '../models/MembershipPlan.model.js';
import Customer from '../models/Customer.model.js';
import AppError from '../utils/AppError.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { getPagination } from '../utils/paginate.js';
import { deductSession } from '../utils/membershipRules.js';
import { localTodayStr } from '../utils/dateUtils.js';

const todayStr = localTodayStr;

const toSubscriptionView = (sub) => {
  const s = sub.toJSON();
  const total = s.sessionsTotal;
  const used = s.sessionsUsed;
  s.sessionsLeft = total === 0 ? null : Math.max(0, total - used);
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
      include: [{ model: Customer, as: 'customer', attributes: ['id', 'name', 'mobile'] }],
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
    const subscription = await CustomerSubscription.findByPk(req.params.id, {
      include: [
        { model: Customer, as: 'customer', attributes: ['id', 'name', 'mobile'] },
        { model: MembershipPlan, as: 'plan', attributes: ['id', 'name'] },
      ],
    });

    if (!subscription || !subscription.isActive) {
      return next(new AppError('Subscription not found', 404));
    }

    const view = toSubscriptionView(subscription);

    const usages = await SubscriptionUsage.findAll({
      where: { subscriptionId: view.id, isActive: true },
      order: [['consumedOn', 'DESC'], ['id', 'DESC']],
    });

    view.usageHistory = usages.map((u) => ({
      id: u.id,
      date: u.consumedOn,
      activity: u.serviceName,
      duration: u.duration || '30 mins',
      staff: u.authorizedBy || 'Operator',
    }));

    sendSuccess(res, 200, 'Subscription fetched successfully', { subscription: view });
  } catch (error) {
    next(error);
  }
};

export const createSubscription = async (req, res, next) => {
  try {
    const customer = await Customer.findByPk(req.body.customerId);
    if (!customer || !customer.isActive) {
      return next(new AppError('Customer not found', 404));
    }

    const body = { ...req.body };

    if (body.planId) {
      const plan = await MembershipPlan.findByPk(body.planId);
      if (plan) {
        body.planName = body.planName || plan.name;
        if (body.sessionsTotal === undefined) {
          body.sessionsTotal = plan.sessionRule === 'unlimited' ? 0 : plan.sessionsCount || 0;
        }
        if (!body.endDate && plan.validityRule === 'duration' && plan.validityValue) {
          let start = body.startDate instanceof Date
            ? new Date(body.startDate.getFullYear(), body.startDate.getMonth(), body.startDate.getDate())
            : new Date(`${String(body.startDate).slice(0, 10)}T00:00:00`);
          if (Number.isNaN(start.getTime())) { start = new Date(); }
          const value = plan.validityValue;
          if (plan.validityUnit === 'Days') {
            start.setDate(start.getDate() + value);
          } else if (plan.validityUnit === 'Weeks') {
            start.setDate(start.getDate() + value * 7);
          } else if (plan.validityUnit === 'Years') {
            start.setFullYear(start.getFullYear() + value);
          } else {
            start.setMonth(start.getMonth() + value);
          }
          body.endDate = `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, '0')}-${String(start.getDate()).padStart(2, '0')}`;
        }
      }
    }

    const subscription = await CustomerSubscription.create(body);
    sendSuccess(res, 201, 'Subscription created successfully', { subscription: toSubscriptionView(subscription) });
  } catch (error) {
    next(error);
  }
};

export const useSubscription = async (req, res, next) => {
  try {
    const result = await deductSession(req.params.id, {
      appointmentId: req.body.appointmentId,
      serviceName: req.body.serviceName,
      duration: req.body.duration,
      sessionsConsumed: req.body.sessionsConsumed || 1,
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
      const total = s.sessionsTotal;
      if (total <= 0) {
        return false;
      }
      const expired = s.endDate && s.endDate < today;
      return s.sessionsUsed >= total && !expired;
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
