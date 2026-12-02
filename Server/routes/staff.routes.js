import { Router } from 'express';
import {
  addStaff,
  getStaff,
  getStaffMember,
  updateStaff,
  deleteStaff,
  markAttendance,
  getPerformance,
} from '../controllers/staff.controller.js';
import { protect, authorize } from '../middleware/auth.middleware.js';
import validate from '../middleware/validate.middleware.js';
import {
  createStaffSchema,
  updateStaffSchema,
  attendanceSchema,
  staffQuerySchema,
} from '../validators/staff.validator.js';

const router = Router();

// All staff routes require authentication
router.use(protect);

router
  .route('/')
  .get(validate(staffQuerySchema, 'query'), getStaff)
  .post(authorize('admin'), validate(createStaffSchema), addStaff);

router
  .route('/:id')
  .get(getStaffMember)
  .patch(authorize('admin'), validate(updateStaffSchema), updateStaff)
  .delete(authorize('admin'), deleteStaff);

// Attendance sub-route
router.post('/:id/attendance', validate(attendanceSchema), markAttendance);

// Performance stats sub-route (cached, lighter response)
router.get('/:id/performance', getPerformance);

export default router;
