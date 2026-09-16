import { Router } from 'express';
import {
  getSettings,
  updateSettings,
} from '../controllers/membershipSetting.controller.js';
import { protect, authorize } from '../middleware/auth.middleware.js';
import validate from '../middleware/validate.middleware.js';
import { updateMembershipSettingSchema } from '../validators/membershipSetting.validator.js';

const router = Router();

router.use(protect);

router
  .route('/')
  .get(getSettings)
  .put(authorize('admin'), validate(updateMembershipSettingSchema), updateSettings);

export default router;
