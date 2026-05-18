import { Router } from 'express';
import {
  bookAppointment,
  getAppointments,
  getAppointment,
  updateAppointment,
  cancelAppointment,
} from '../controllers/appointment.controller.js';
import { protect } from '../middleware/auth.middleware.js';
import validate from '../middleware/validate.middleware.js';
import {
  createAppointmentSchema,
  updateAppointmentSchema,
  appointmentQuerySchema,
} from '../validators/appointment.validator.js';

const router = Router();

// All appointment routes require authentication
router.use(protect);

router
  .route('/')
  .get(validate(appointmentQuerySchema, 'query'), getAppointments)
  .post(validate(createAppointmentSchema), bookAppointment);

router
  .route('/:id')
  .get(getAppointment)
  .patch(validate(updateAppointmentSchema), updateAppointment);

// Separate cancel route — semantically clearer than PATCH /:id with status='cancelled'
router.patch('/:id/cancel', cancelAppointment);

export default router;
