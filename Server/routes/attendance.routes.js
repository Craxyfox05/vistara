import { Router } from 'express';
import {
  getAllAttendance,
  getMyAttendance,
  updateAttendance,
} from '../controllers/attendance.controller.js';
import { protect, authorize } from '../middleware/auth.middleware.js';

const router = Router();

router.use(protect);

router.get('/', authorize('admin'), getAllAttendance);
router.get('/me', getMyAttendance);
router.patch('/:id', updateAttendance);

export default router;
