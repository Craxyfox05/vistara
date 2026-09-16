import AppError from '../utils/AppError.js';

export const checkPermission = (...requiredPermissions) => {
  return (req, res, next) => {
    if (req.user.role === 'admin') {
      return next();
    }

    const userPermissions = req.user.permissions || [];
    const hasAll = requiredPermissions.every((p) => userPermissions.includes(p));
    if (!hasAll) {
      return next(
        new AppError(
          `Access denied. Required permission(s): ${requiredPermissions.join(', ')}`,
          403,
        ),
      );
    }
    next();
  };
};
