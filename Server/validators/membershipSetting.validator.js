import Joi from 'joi';

export const updateMembershipSettingSchema = Joi.object({
  deductOnNoShow: Joi.boolean(),
  deductTrigger: Joi.string().valid('completion', 'booking'),
  blockNonCoveredActivities: Joi.boolean(),
  refundPolicyNote: Joi.string().trim().max(1000).allow(''),
}).min(1);
