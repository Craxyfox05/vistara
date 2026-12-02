import { Router } from 'express';
import { protect } from '../middleware/auth.middleware.js';
import { checkPermission } from '../middleware/permission.middleware.js';
import {
  getPermissions,
  getUsersWithPermissions,
  updateUserPermissions,
} from '../controllers/permissions.controller.js';

const router = Router();

router.use(protect);

router.get('/', getPermissions);
router.get('/users', checkPermission('permissions:manage'), getUsersWithPermissions);
router.put('/users/:id', checkPermission('permissions:manage'), updateUserPermissions);

export default router;
