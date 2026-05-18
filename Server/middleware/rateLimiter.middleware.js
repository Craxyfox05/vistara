import rateLimit from 'express-rate-limit';
import { sendError } from '../utils/apiResponse.js';

/**
 * Consistent rate-limit exceeded response using our standard format.
 */
const rateLimitHandler = (req, res) => {
  sendError(res, 429, 'Too many requests. Please slow down and try again later.');
};

/**
 * Global rate limiter — applies to all routes.
 * Default: 100 requests per 15 minutes per IP.
 */
export const globalLimiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS, 10) || 15 * 60 * 1000,
  max: parseInt(process.env.RATE_LIMIT_MAX, 10) || 100,
  standardHeaders: true,  // Return RateLimit-* headers (useful for mobile clients)
  legacyHeaders: false,
  handler: rateLimitHandler,
  message: 'Too many requests from this IP, please try again later.',
});

/**
 * Strict limiter for auth endpoints — prevents brute-force and credential stuffing.
 * 5 attempts per 15 minutes per IP.
 */
export const authLimiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS, 10) || 15 * 60 * 1000,
  max: parseInt(process.env.AUTH_RATE_LIMIT_MAX, 10) || 5,
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true, // Only count failed attempts
  handler: rateLimitHandler,
  message: 'Too many login attempts. Please wait 15 minutes before trying again.',
});
