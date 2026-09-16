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
  if (!serviceId) {
    return false;
  }
  const plan = subscription?.plan;
  if (!plan) {
    return false;
  }
  if (plan.scopeRule === 'all') {
    return true;
  }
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
  if (!subscriptions || !subscriptions.length) {
    return null;
  }
  const withRemaining = subscriptions.filter(
    (s) => s.sessionsTotal === 0 || s.sessionsUsed < s.sessionsTotal,
  );
  const pool = withRemaining.length ? withRemaining : subscriptions;
  const covering = pool.find((s) => subscriptionCoversService(s, serviceId));
  return covering || pool[0];
};

export const deductSession = async (
  subscriptionId,
  { appointmentId, serviceName, duration, sessionsConsumed = 1, authorizedBy },
) => {
  const subscription = await CustomerSubscription.findByPk(subscriptionId);
  if (!subscription || !subscription.isActive) {
    return { deducted: false, reason: 'subscription_not_found' };
  }
  if (subscription.status === 'Cancelled') {
    return { deducted: false, reason: 'cancelled' };
  }

  const total = subscription.sessionsTotal;
  const consumed = sessionsConsumed;

  if (total > 0) {
    const remaining = total - subscription.sessionsUsed;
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

  const usage = await SubscriptionUsage.create({
    subscriptionId: subscription.id,
    appointmentId: appointmentId || null,
    serviceName: serviceName || 'Service',
    duration: duration || '30 mins',
    consumedOn: todayStr(),
    authorizedBy: authorizedBy || null,
  });

  const newUsed = subscription.sessionsUsed + consumed;
  await subscription.update({ sessionsUsed: newUsed });

  if (total > 0 && newUsed >= total) {
    await subscription.update({ status: 'Exhausted' });
  }

  return { deducted: true, usage, subscription };
};

export const autoDeductForCustomer = async (customerId, { serviceId, appointmentId, serviceName, authorizedBy }) => {
  const subscriptions = await findActiveSubscriptions(customerId);
  const target = pickDeductibleSubscription(subscriptions, serviceId);
  if (!target) {
    return { deducted: false, reason: 'no_active_subscription' };
  }
  return deductSession(target.id, {
    appointmentId,
    serviceName: serviceName || 'Service',
    authorizedBy,
  });
};
