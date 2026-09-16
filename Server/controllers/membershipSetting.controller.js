import MembershipSetting from '../models/MembershipSetting.model.js';
import { sendSuccess } from '../utils/apiResponse.js';

const DEFAULT_SETTINGS = {
  deductOnNoShow: true,
  deductTrigger: 'completion',
  blockNonCoveredActivities: false,
  refundPolicyNote: 'Unused sessions are non-refundable after 30 days from purchase.',
};

export const getSettings = async (req, res, next) => {
  try {
    let settings = await MembershipSetting.findOne({ order: [['id', 'ASC']] });
    if (!settings) {
      settings = await MembershipSetting.create(DEFAULT_SETTINGS);
    }
    sendSuccess(res, 200, 'Membership settings fetched successfully', { settings });
  } catch (error) {
    next(error);
  }
};

export const updateSettings = async (req, res, next) => {
  try {
    let settings = await MembershipSetting.findOne({ order: [['id', 'ASC']] });
    if (!settings) {
      settings = await MembershipSetting.create({ ...DEFAULT_SETTINGS, ...req.body });
    } else {
      await settings.update(req.body);
    }
    sendSuccess(res, 200, 'Membership settings updated successfully', { settings });
  } catch (error) {
    next(error);
  }
};
