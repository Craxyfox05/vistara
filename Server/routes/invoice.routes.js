import { Router } from 'express';
import {
  createInvoice,
  getInvoices,
  getInvoice,
  updateInvoice,
  deleteInvoice,
} from '../controllers/invoice.controller.js';
import { protect, authorize } from '../middleware/auth.middleware.js';
import validate from '../middleware/validate.middleware.js';
import {
  createInvoiceSchema,
  updateInvoiceSchema,
  invoiceQuerySchema,
} from '../validators/invoice.validator.js';

const router = Router();

// All invoice routes require authentication
router.use(protect);

router
  .route('/')
  .get(validate(invoiceQuerySchema, 'query'), getInvoices)
  .post(validate(createInvoiceSchema), createInvoice);

router
  .route('/:id')
  .get(getInvoice)
  .patch(authorize('admin'), validate(updateInvoiceSchema), updateInvoice)
  .delete(authorize('admin'), deleteInvoice); // Only admins can delete

export default router;
