import rateLimit from 'express-rate-limit';
import { sendError } from '../utils/apiResponse.js';

/**
 * Consistent rate-limit exceeded response using our standard format.
 */
const rateLimitHandler = (req, res) => {
  sendError(res, 429, 'Too many requests. Please slow down and try again later.');
};

/**
 * Auth-specific 429 response. The generic "Too many requests" message made a
 * blocked login look like a dead server; this tells the user it is a temporary
 * cooldown on their account, so they don't think the backend crashed.
 */
const authRateLimitHandler = (req, res) => {
  const minutes = Math.ceil((parseInt(process.env.RATE_LIMIT_WINDOW_MS, 10) || 15 * 60 * 1000) / 60000);
  sendError(res, 429, `Too many failed login attempts. Please wait ${minutes} minutes before trying again.`);
};

/**
 * Global rate limiter — applies to all routes.
 * Each frontend page load fires multiple batched API requests (e.g. Reports
 * and Invoice pages issue 4-12 parallel calls), so the cap must account for
 * that or normal navigation trips the limiter and every page 429s.
 * Default: 1000 requests per 15 minutes per IP.
 */
export const globalLimiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS, 10) || 15 * 60 * 1000,
  max: parseInt(process.env.RATE_LIMIT_MAX, 10) || 1000,
  standardHeaders: true,  // Return RateLimit-* headers (useful for mobile clients)
  legacyHeaders: false,
  handler: rateLimitHandler,
  message: 'Too many requests from this IP, please try again later.',
});

/**
 * Strict limiter for auth endpoints — prevents brute-force and credential stuffing.
 * 5 failed attempts per 15 minutes per account (IP + email).
 */
export const authLimiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS, 10) || 15 * 60 * 1000,
  max: parseInt(process.env.AUTH_RATE_LIMIT_MAX, 10) || 5,
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true, // Only count failed attempts
  // Throttle per ACCOUNT (IP + email) instead of per IP. The previous per-IP
  // key meant 5 wrong passwords on one account locked out EVERYONE on the same
  // IP/machine (all dev traffic comes from 127.0.0.1 via the Vite proxy), so
  // even the correct password returned 429 for 15 minutes and the whole login
  // page looked like a crashed server. Per-account keying keeps brute-force
  // protection while letting other accounts/staff keep working.
  keyGenerator: (req) => `${req.ip}:${String((req.body && req.body.email) || '').trim().toLowerCase()}`,
  handler: authRateLimitHandler,
  message: 'Too many login attempts. Please wait 15 minutes before trying again.',
});
