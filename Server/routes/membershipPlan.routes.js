import { Router } from 'express';
import {
  getPlans,
  getPlan,
  createPlan,
  updatePlan,
  duplicatePlan,
  deletePlan,
} from '../controllers/membershipPlan.controller.js';
import { protect, authorize } from '../middleware/auth.middleware.js';
import validate from '../middleware/validate.middleware.js';
import {
  createMembershipPlanSchema,
  updateMembershipPlanSchema,
  membershipPlanQuerySchema,
} from '../validators/membershipPlan.validator.js';

const router = Router();

router.use(protect);

router
  .route('/')
  .get(validate(membershipPlanQuerySchema, 'query'), getPlans)
  .post(authorize('admin'), validate(createMembershipPlanSchema), createPlan);

router
  .route('/:id')
  .get(getPlan)
  .patch(authorize('admin'), validate(updateMembershipPlanSchema), updatePlan)
  .delete(authorize('admin'), deletePlan);

router.post('/:id/duplicate', authorize('admin'), duplicatePlan);

export default router;
