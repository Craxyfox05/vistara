import jwt from 'jsonwebtoken';

/**
 * Generate a short-lived ACCESS token (default 15 minutes).
 * Sent in the response body / Authorization header.
 * @param {object} payload - Data to embed (userId, role, etc.)
 */
export const generateAccessToken = (payload) => {
  return jwt.sign(payload, process.env.JWT_ACCESS_SECRET, {
    expiresIn: process.env.JWT_ACCESS_EXPIRES || '15m',
  });
};

/**
 * Generate a long-lived REFRESH token (default 7 days).
 * Used to obtain new access tokens without re-login.
 * @param {object} payload - Data to embed (userId only is recommended)
 */
export const generateRefreshToken = (payload) => {
  return jwt.sign(payload, process.env.JWT_REFRESH_SECRET, {
    expiresIn: process.env.JWT_REFRESH_EXPIRES || '7d',
  });
};

/**
 * Verify a JWT and return the decoded payload.
 * Throws a JsonWebTokenError or TokenExpiredError on failure.
 * @param {string} token
 * @param {string} secret
 */
export const verifyToken = (token, secret) => {
  return jwt.verify(token, secret);
};
