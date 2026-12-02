import { Router } from 'express';
import {
  getSalesSummary,
  getMonthlyRevenue,
  getTopServices,
  getStaffPerformance,
} from '../controllers/reports.controller.js';
import { getMembershipReports } from '../controllers/subscription.controller.js';
import { protect, authorize } from '../middleware/auth.middleware.js';

const router = Router();

// All report routes require authentication
// Using authorize('admin') to protect sensitive financial data
router.use(protect, authorize('admin'));

router.get('/sales', getSalesSummary);
router.get('/revenue/monthly', getMonthlyRevenue);
router.get('/services/top', getTopServices);
router.get('/staff/performance', getStaffPerformance);
router.get('/memberships', getMembershipReports);

export default router;
