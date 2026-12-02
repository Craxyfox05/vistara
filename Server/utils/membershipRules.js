import { sequelize } from '../config/sequelize.js';
import CustomerSubscription from '../models/CustomerSubscription.model.js';
import MembershipPlan from '../models/MembershipPlan.model.js';
import MembershipSetting from '../models/MembershipSetting.model.js';
import SubscriptionUsage from '../models/SubscriptionUsage.model.js';
import { localTodayStr } from './dateUtils.js';

const todayStr = localTodayStr;

export const getMembershipSettings = async () => {
  let settings = await MembershipSetting.findOne({ order: [['id', 'ASC']] });
  if (!settings) {
    settings = await MembershipSetting.create({
      deductOnNoShow: true,
      deductTrigger: 'completion',
      blockNonCoveredActivities: false,
      refundPolicyNote: 'Unused sessions are non-refundable after 30 days from purchase.',
    });
  }
  return settings;
};

export const subscriptionCoversService = (subscription, serviceId) => {
  if (!serviceId) return false;
  const plan = subscription?.plan;
  if (!plan) return false;
  if (plan.scopeRule === 'all') return true;
  let activities = [];
  try {
    activities = JSON.parse(plan.activities || '[]');
  } catch {
    activities = [];
  }
  return activities.some((a) => String(a.serviceId) === String(serviceId));
};

export const findActiveSubscriptions = async (customerId) => {
  return CustomerSubscription.findAll({
    where: { customerId, status: 'Active', isActive: true },
    include: [{ model: MembershipPlan, as: 'plan' }],
    order: [['createdAt', 'ASC']],
  });
};

export const pickDeductibleSubscription = (subscriptions, serviceId) => {
  if (!subscriptions || !subscriptions.length) return null;
  const withRemaining = subscriptions.filter(
    (s) => Number(s.sessionsTotal) === 0 || Number(s.sessionsUsed) < Number(s.sessionsTotal),
  );
  const pool = withRemaining.length ? withRemaining : subscriptions;
  const covering = pool.find((s) => subscriptionCoversService(s, serviceId));
  return covering || pool[0];
};

export const getSessionUnits = (duration, explicitUnits) => {
  if (explicitUnits !== undefined && explicitUnits !== null && !isNaN(Number(explicitUnits))) {
    return parseFloat(Number(explicitUnits).toFixed(1));
  }
  if (!duration) return 1.0;
  const match = String(duration).match(/\d+/);
  if (!match) return 1.0;
  const mins = parseInt(match[0], 10);
  if (mins === 30) return 0.5;
  if (mins === 60) return 1.0;
  if (mins === 90) return 1.5;
  return parseFloat((mins / 60).toFixed(1));
};

export const deductSession = async (
  subscriptionId,
  { appointmentId, serviceName, duration, sessionsConsumed, authorizedBy },
) => {
  const subscription = await CustomerSubscription.findByPk(subscriptionId);
  if (!subscription || !subscription.isActive) {
    return { deducted: false, reason: 'subscription_not_found' };
  }
  if (subscription.status === 'Cancelled') {
    return { deducted: false, reason: 'cancelled' };
  }

  const total = parseFloat(Number(subscription.sessionsTotal || 0).toFixed(1));
  const currentUsed = parseFloat(Number(subscription.sessionsUsed || 0).toFixed(1));

  // Determine decimal consumed: 30 min -> 0.5, 60 min -> 1.0, 90 min -> 1.5
  const consumed = getSessionUnits(duration, sessionsConsumed);

  if (total > 0) {
    const remaining = parseFloat((total - currentUsed).toFixed(1));
    if (remaining <= 0) {
      return { deducted: false, reason: 'no_sessions' };
    }
    if (consumed > remaining) {
      return { deducted: false, reason: 'not_enough' };
    }
  }

  if (appointmentId) {
    const existing = await SubscriptionUsage.findOne({
      where: { appointmentId, isActive: true },
    });
    if (existing) {
      return { deducted: false, reason: 'already_deducted', usage: existing, subscription };
    }
  }

  // 1. Create redemption log
  const usage = await SubscriptionUsage.create({
    subscriptionId: subscription.id,
    appointmentId: appointmentId || null,
    serviceName: serviceName || 'Spa Service',
    duration: duration || '30 mins',
    consumedOn: todayStr(),
    authorizedBy: authorizedBy || 'Staff',
    isActive: true,
  });

  // 2. Increment exact decimal
  const newUsed = parseFloat((currentUsed + consumed).toFixed(1));

  // Directly update database to prevent any auto-casting back to integer
  await sequelize.query(
    `UPDATE customer_subscriptions 
     SET sessions_used = :newUsed, 
         status = CASE WHEN :total > 0 AND :newUsed >= :total THEN 'Exhausted' ELSE status END
     WHERE id = :subId`,
    {
      replacements: { newUsed, total, subId: subscription.id },
    }
  );

  subscription.sessionsUsed = newUsed;
  if (total > 0 && newUsed >= total) {
    subscription.status = 'Exhausted';
  }

  return { deducted: true, usage, subscription };
};

export const autoDeductForCustomer = async (customerId, { serviceId, appointmentId, serviceName, duration, authorizedBy }) => {
  const subscriptions = await findActiveSubscriptions(customerId);
  const target = pickDeductibleSubscription(subscriptions, serviceId);
  if (!target) {
    return { deducted: false, reason: 'no_active_subscription' };
  }
  return deductSession(target.id, {
    appointmentId,
    serviceName: serviceName || 'Service',
    duration: duration || '30 mins',
    authorizedBy,
  });
};