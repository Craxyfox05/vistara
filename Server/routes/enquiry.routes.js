import { Router } from 'express';
import {
  getEnquiries,
  createEnquiry,
  updateEnquiry,
  convertEnquiry,
} from '../controllers/enquiry.controller.js';
import { protect } from '../middleware/auth.middleware.js';
import validate from '../middleware/validate.middleware.js';
import {
  createEnquirySchema,
  updateEnquirySchema,
  enquiryQuerySchema,
} from '../validators/enquiry.validator.js';

const router = Router();

router.use(protect);

router
  .route('/')
  .get(validate(enquiryQuerySchema, 'query'), getEnquiries)
  .post(validate(createEnquirySchema), createEnquiry);

router.patch('/:id', validate(updateEnquirySchema), updateEnquiry);

router.post('/:id/convert', convertEnquiry);

export default router;
