import { Router } from 'express';
import {
  addProduct,
  getInventory,
  updateProduct,
  deleteProduct,
} from '../controllers/inventory.controller.js';
import { protect, authorize } from '../middleware/auth.middleware.js';
import validate from '../middleware/validate.middleware.js';
import {
  createInventorySchema,
  updateInventorySchema,
  inventoryQuerySchema,
} from '../validators/inventory.validator.js';

const router = Router();

// All inventory routes require authentication
router.use(protect);

router
  .route('/')
  .get(validate(inventoryQuerySchema, 'query'), getInventory)
  .post(authorize('admin'), validate(createInventorySchema), addProduct);

router
  .route('/:id')
  .patch(authorize('admin'), validate(updateInventorySchema), updateProduct)
  .delete(authorize('admin'), deleteProduct);

export default router;
