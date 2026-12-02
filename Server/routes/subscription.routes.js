import { Router } from 'express';
import {
  getSubscriptions,
  getSubscription,
  createSubscription,
  useSubscription,
  cancelSubscription,
  getMembershipReports,
} from '../controllers/subscription.controller.js';
import { protect } from '../middleware/auth.middleware.js';

const router = Router();

router.use(protect);

router
  .route('/')
  .get(getSubscriptions)
  .post(createSubscription);

router.get('/reports', getMembershipReports);

router.route('/:id').get(getSubscription);

router.post('/:id/use', useSubscription);
router.patch('/:id/cancel', cancelSubscription);

export default router;