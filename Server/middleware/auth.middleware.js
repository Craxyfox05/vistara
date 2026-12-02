import User from '../models/User.model.js';
import AppError from '../utils/AppError.js';
import { verifyToken } from '../utils/generateTokens.js';

export const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return next(new AppError('No token provided. Please log in.', 401));
    }

    const token = authHeader.split(' ')[1];

    let decoded;
    try {
      decoded = verifyToken(token, process.env.JWT_ACCESS_SECRET);
    } catch (err) {
      if (err.name === 'TokenExpiredError') {
        return next(new AppError('Access token expired. Please refresh.', 401));
      }
      return next(new AppError('Invalid token. Please log in again.', 401));
    }

    const user = await User.findByPk(decoded.id);
    if (!user || !user.isActive) {
      return next(new AppError('User belonging to this token is no longer active.', 401));
    }

    if (decoded.tokenVersion !== undefined && user.tokenVersion !== decoded.tokenVersion) {
      return next(new AppError('Token revoked. Please log in again.', 401));
    }

    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
};

export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return next(
        new AppError(
          `Access denied. Role '${req.user.role}' is not authorized for this action.`,
          403,
        ),
      );
    }
    next();
  };
};
