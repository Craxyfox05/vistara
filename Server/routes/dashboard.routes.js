import { Router } from 'express';
import { getDashboardSummary } from '../controllers/dashboard.controller.js';
import { protect, authorize } from '../middleware/auth.middleware.js';

const router = Router();

router.use(protect, authorize('admin'));

router.get('/', getDashboardSummary);

export default router;
