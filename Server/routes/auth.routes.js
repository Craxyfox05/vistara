import { Router } from 'express';
import { register, login, refresh, getMe, resetPassword, logout } from '../controllers/auth.controller.js';
import { protect } from '../middleware/auth.middleware.js';
import { authLimiter } from '../middleware/rateLimiter.middleware.js';
import validate from '../middleware/validate.middleware.js';
import { registerSchema, loginSchema, refreshSchema, resetPasswordSchema } from '../validators/auth.validator.js';

const router = Router();

// Apply strict rate limiting to all auth routes
router.use(authLimiter);

router.post('/register', validate(registerSchema), register);
router.post('/login', validate(loginSchema), login);
router.post('/refresh', validate(refreshSchema), refresh);
router.get('/me', protect, getMe);
router.post('/reset-password', protect, validate(resetPasswordSchema), resetPassword);
router.post('/logout', protect, logout);

export default router;
