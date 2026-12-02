import { Router } from 'express';
import {
  createService,
  getServices,
  getService,
  updateService,
  deleteService,
} from '../controllers/service.controller.js';
import { protect, authorize } from '../middleware/auth.middleware.js';
import validate from '../middleware/validate.middleware.js';
import {
  createServiceSchema,
  updateServiceSchema,
  serviceQuerySchema,
} from '../validators/service.validator.js';

const router = Router();

router.use(protect);

router
  .route('/')
  .get(validate(serviceQuerySchema, 'query'), getServices)
  .post(authorize('admin', 'staff'), validate(createServiceSchema), createService);

router
  .route('/:id')
  .get(getService)
  .patch(authorize('admin'), validate(updateServiceSchema), updateService)
  .delete(authorize('admin'), deleteService);

export default router;
