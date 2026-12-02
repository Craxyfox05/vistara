import { Op } from 'sequelize';
import { sequelize } from '../config/sequelize.js';
import MembershipPlan from '../models/MembershipPlan.model.js';
import CustomerSubscription from '../models/CustomerSubscription.model.js';
import Customer from '../models/Customer.model.js';
import AppError from '../utils/AppError.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { getPagination } from '../utils/paginate.js';

// Safe parser to prevent JSON.parse syntax crashes
const parseActivities = (plan) => {
  if (!plan) return null;
  const plain = plan.toJSON ? plan.toJSON() : { ...plan };

  if (typeof plain.activities === 'string') {
    try {
      plain.activities = JSON.parse(plain.activities);
    } catch {
      plain.activities = [];
    }
  } else if (!Array.isArray(plain.activities)) {
    plain.activities = [];
  }

  return plain;
};

export const getPlans = async (req, res, next) => {
  try {
    const { offset, limit, buildMeta } = getPagination(req.query);

    const where = { isActive: true };
    if (req.query.status) {
      where.status = req.query.status;
    }
    if (req.query.search) {
      where.name = { [Op.like]: `%${req.query.search}%` };
    }

    const { count, rows } = await MembershipPlan.findAndCountAll({
      where,
      offset,
      limit,
      order: [['createdAt', 'DESC']],
    });

    const planIds = rows.map((p) => p.id);
    const subscriberMap = {};

    // Safely aggregate subscriber counts without failing on strict MySQL ONLY_FULL_GROUP_BY
    if (planIds.length > 0) {
      try {
        const subscriberRows = await CustomerSubscription.findAll({
          where: {
            planId: { [Op.in]: planIds },
            status: 'Active',
            isActive: true,
          },
          attributes: [
            'planId',
            [sequelize.fn('COUNT', sequelize.col('id')), 'subscriberCount'],
          ],
          group: ['planId'],
          raw: true,
        });

        subscriberRows.forEach((s) => {
          subscriberMap[s.planId] = parseInt(s.subscriberCount, 10) || 0;
        });
      } catch (countErr) {
        console.warn('Subscriber aggregation skipped:', countErr.message);
      }
    }

    const plans = rows.map((p) => {
      const plain = parseActivities(p);
      plain.subscriberCount = subscriberMap[plain.id] || 0;
      return plain;
    });

    sendSuccess(
      res,
      200,
      'Membership plans fetched successfully',
      { plans, membershipPlans: plans },
      buildMeta(count)
    );
  } catch (error) {
    console.error('[getPlans Error]:', error);
    next(error);
  }
};

export const getPlan = async (req, res, next) => {
  try {
    const plan = await MembershipPlan.findByPk(req.params.id);
    if (!plan || !plan.isActive) {
      return next(new AppError('Membership plan not found', 404));
    }

    const plain = parseActivities(plan);

    let subscriberList = [];
    try {
      const subscribers = await CustomerSubscription.findAll({
        where: { planId: plain.id, isActive: true },
        include: [
          {
            model: Customer,
            as: 'customer',
            attributes: ['id', 'name', 'mobile'],
          },
        ],
        order: [['createdAt', 'DESC']],
      });

      subscriberList = subscribers.map((sub) => {
        const s = sub.toJSON ? sub.toJSON() : sub;
        const total = s.sessionsTotal;
        const used = s.sessionsUsed || 0;
        const sessionsLeft = total === 0 ? null : Math.max(0, total - used);
        return {
          id: s.id,
          name: s.customer?.name || 'Unknown',
          started: s.startDate,
          sessionsLeft,
          totalSessions: total,
          expiry: s.endDate,
          status: s.status,
        };
      });
    } catch (subErr) {
      console.warn('Subscribers lookup skipped:', subErr.message);
    }

    const activeCount = subscriberList.filter((s) => s.status === 'Active').length;

    sendSuccess(res, 200, 'Membership plan fetched successfully', {
      plan: plain,
      subscriberCount: activeCount,
      subscribers: subscriberList,
    });
  } catch (error) {
    next(error);
  }
};

export const createPlan = async (req, res, next) => {
  try {
    const body = { ...req.body };
    body.activities = JSON.stringify(body.activities || []);
    body.createdBy = req.user?.id || null;
    const plan = await MembershipPlan.create(body);
    sendSuccess(res, 201, 'Membership plan created successfully', { plan: parseActivities(plan) });
  } catch (error) {
    next(error);
  }
};

export const updatePlan = async (req, res, next) => {
  try {
    const plan = await MembershipPlan.findByPk(req.params.id);
    if (!plan || !plan.isActive) {
      return next(new AppError('Membership plan not found', 404));
    }

    const body = { ...req.body };
    if (body.activities !== undefined) {
      body.activities = JSON.stringify(body.activities);
    }
    await plan.update(body);
    sendSuccess(res, 200, 'Membership plan updated successfully', { plan: parseActivities(plan) });
  } catch (error) {
    next(error);
  }
};

export const duplicatePlan = async (req, res, next) => {
  try {
    const plan = await MembershipPlan.findByPk(req.params.id);
    if (!plan || !plan.isActive) {
      return next(new AppError('Membership plan not found', 404));
    }

    const source = parseActivities(plan);
    const copy = await MembershipPlan.create({
      name: `${source.name} (Copy)`,
      price: source.price,
      sessionRule: source.sessionRule,
      sessionsCount: source.sessionsCount,
      validityRule: source.validityRule,
      validityValue: source.validityValue,
      validityUnit: source.validityUnit,
      scopeRule: source.scopeRule,
      activities: JSON.stringify(source.activities || []),
      status: 'Draft',
      createdBy: req.user?.id || null,
    });

    sendSuccess(res, 201, 'Membership plan duplicated successfully', { plan: parseActivities(copy) });
  } catch (error) {
    next(error);
  }
};

export const deletePlan = async (req, res, next) => {
  try {
    const plan = await MembershipPlan.findByPk(req.params.id);
    if (!plan) {
      return next(new AppError('Membership plan not found', 404));
    }

    await plan.destroy();
    sendSuccess(res, 200, 'Membership plan deleted successfully');
  } catch (error) {
    next(error);
  }
};