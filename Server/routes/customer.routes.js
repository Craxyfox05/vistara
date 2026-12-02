import { Router } from 'express';
import {
  createCustomer,
  getCustomers,
  getCustomer,
  updateCustomer,
  deleteCustomer,
} from '../controllers/customer.controller.js';
import { protect, authorize } from '../middleware/auth.middleware.js';
import validate from '../middleware/validate.middleware.js';
import {
  createCustomerSchema,
  updateCustomerSchema,
  customerQuerySchema,
} from '../validators/customer.validator.js';

const router = Router();

// All customer routes require authentication
router.use(protect);

router
  .route('/')
  .get(validate(customerQuerySchema, 'query'), getCustomers)
  .post(validate(createCustomerSchema), createCustomer);

router
  .route('/:id')
  .get(getCustomer)
  .patch(validate(updateCustomerSchema), updateCustomer)
  .delete(authorize('admin'), deleteCustomer); // Only admins can delete

export default router;
