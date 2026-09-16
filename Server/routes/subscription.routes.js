import { Router } from 'express';
import {
  getSubscriptions,
  getSubscription,
  createSubscription,
  useSubscription,
  cancelSubscription,
} from '../controllers/subscription.controller.js';
import { protect } from '../middleware/auth.middleware.js';
import validate from '../middleware/validate.middleware.js';
import {
  createSubscriptionSchema,
  useSubscriptionSchema,
  subscriptionQuerySchema,
} from '../validators/subscription.validator.js';

const router = Router();

router.use(protect);

router
  .route('/')
  .get(validate(subscriptionQuerySchema, 'query'), getSubscriptions)
  .post(validate(createSubscriptionSchema), createSubscription);

router.route('/:id').get(getSubscription);

router.post('/:id/use', validate(useSubscriptionSchema), useSubscription);
router.patch('/:id/cancel', cancelSubscription);

export default router;
