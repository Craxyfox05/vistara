import { Router } from 'express';
import { register, login, refresh, getMe, resetPassword, adminResetPassword, logout } from '../controllers/auth.controller.js';
import { protect, authorize } from '../middleware/auth.middleware.js';
import { authLimiter } from '../middleware/rateLimiter.middleware.js';
import validate from '../middleware/validate.middleware.js';
import { registerSchema, loginSchema, refreshSchema, resetPasswordSchema, adminResetPasswordSchema } from '../validators/auth.validator.js';

const router = Router();

// Register is the only public auth endpoint still brute-force limited. Login
// throttling lives inside the login controller (loginThrottle.js) so a correct
// password always logs the user in; the other auth routes are protect-gated.
router.post('/register', authLimiter, validate(registerSchema), register);
router.post('/login', validate(loginSchema), login);
router.post('/refresh', validate(refreshSchema), refresh);
router.get('/me', protect, getMe);
router.post('/reset-password', protect, validate(resetPasswordSchema), resetPassword);
router.post('/admin/reset-password', protect, authorize('admin'), validate(adminResetPasswordSchema), adminResetPassword);
router.post('/logout', protect, logout);

export default router;
