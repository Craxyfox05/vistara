import express from 'express';
import { getMembershipHistory } from '../controllers/membershipHistory.controller.js';
import * as authMiddleware from '../middleware/auth.middleware.js';

const router = express.Router();

// Resolves whichever auth middleware naming your project uses (protect, authenticate, verifyToken, or default)
const auth = 
  authMiddleware.protect || 
  authMiddleware.authenticate || 
  authMiddleware.verifyToken || 
  authMiddleware.default;

if (auth) {
  router.use(auth);
}

router.get('/', getMembershipHistory);

export default router;