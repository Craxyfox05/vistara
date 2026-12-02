import bcrypt from 'bcryptjs';
import User, { defaultPermissionsForRole } from '../models/User.model.js';
import Staff from '../models/Staff.model.js';
import AppError from '../utils/AppError.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { generateAccessToken, generateRefreshToken, verifyToken } from '../utils/generateTokens.js';
import { clearLoginThrottle, loginThrottleMessage, recordLoginFailure } from '../utils/loginThrottle.js';

const sanitizeUser = (user) => {
  const obj = user.toJSON();
  delete obj.password;
  delete obj.refreshToken;
  delete obj.tokenVersion;
  return obj;
};

const assignDefaultPermissions = async (user) => {
  if (!user.permissions || !user.permissions.length) {
    user.permissions = defaultPermissionsForRole(user.role);
    await user.save({ fields: ['permissions'] });
  }
};

export const register = async (req, res, next) => {
  try {
    const { name, email, phone, password, role } = req.body;

    // In production, public self-registration is disabled once at least one
    // user exists (unless ALLOW_PUBLIC_REGISTER=true). First-boot still works.
    if (process.env.NODE_ENV === 'production' && process.env.ALLOW_PUBLIC_REGISTER !== 'true') {
      const userCount = await User.count();
      if (userCount > 0) {
        const authHeader = req.headers.authorization || '';
        const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
        let isAdmin = false;
        if (token) {
          try {
            const decoded = verifyToken(token, process.env.JWT_ACCESS_SECRET);
            isAdmin = decoded?.role === 'admin';
          } catch {
            isAdmin = false;
          }
        }
        if (!isAdmin) {
          return next(new AppError('Public registration is disabled. Ask an admin to create accounts.', 403));
        }
      }
    }

    const existing = await User.scope('withSecrets').findOne({ where: { email } });

    // An ACTIVE account with this email exists → block duplicate registration,
    // UNLESS the email was already freed by removing that person's staff
    // profile. The old remove flow only set Staff.isActive=false and never
    // deactivated the login account, so legacy removed employees still have an
    // active User row — treat that as a freed email too.
    if (existing && existing.isActive) {
      const removedStaff = await Staff.findOne({ where: { email, isActive: false } });
      if (!removedStaff || removedStaff.userId !== existing.id) {
        return next(new AppError('An account with this email already exists.', 409));
      }
      existing.isActive = false;
    }

    // The email was previously used by a removed/deactivated account → reuse
    // the freed email instead of locking it forever.
    if (existing && !existing.isActive) {
      const oldStaff = await Staff.findOne({ where: { userId: existing.id } });
      if (oldStaff) {
        oldStaff.userId = null;
        await oldStaff.save({ fields: ['userId'] });
      }

      existing.name = name;
      existing.phone = phone || null;
      existing.password = password;
      existing.role = role;
      existing.isActive = true;
      existing.mustChangePassword = role !== 'admin';
      existing.permissions = defaultPermissionsForRole(role);
      existing.tokenVersion += 1;
      existing.refreshToken = null;
      await existing.save();

      const accessToken = generateAccessToken({ id: existing.id, role: existing.role, tokenVersion: existing.tokenVersion, permissions: existing.permissions });
      const refreshToken = generateRefreshToken({ id: existing.id, tokenVersion: existing.tokenVersion });

      existing.refreshToken = await bcrypt.hash(refreshToken, 10);
      await existing.save();

      return sendSuccess(res, 201, 'Account created successfully', {
        user: sanitizeUser(existing),
        accessToken,
        refreshToken,
      });
    }

    const user = await User.create({ name, email, phone, password, role, mustChangePassword: role !== 'admin' });
    await assignDefaultPermissions(user);

    const accessToken = generateAccessToken({ id: user.id, role: user.role, tokenVersion: user.tokenVersion, permissions: user.permissions });
    const refreshToken = generateRefreshToken({ id: user.id, tokenVersion: user.tokenVersion });

    user.refreshToken = await bcrypt.hash(refreshToken, 10);
    await user.save();

    sendSuccess(res, 201, 'Account created successfully', {
      user: sanitizeUser(user),
      accessToken,
      refreshToken,
    });
  } catch (error) {
    next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // The password is ALWAYS verified, even when the account is in a cooldown
    // block, so entering the correct password always logs the user in and
    // clears any accumulated failed attempts. Only wrong passwords are
    // throttled.
    const user = await User.scope('withSecrets').findOne({ where: { email, isActive: true } });
    const credentialsOk = Boolean(user) && (await user.comparePassword(password));

    if (!credentialsOk) {
      const blocked = recordLoginFailure(req.ip, email);
      if (blocked) {
        return next(new AppError(loginThrottleMessage(), 429));
      }
      return next(new AppError('Invalid email or password.', 401));
    }

    clearLoginThrottle(req.ip, email);

    await assignDefaultPermissions(user);

    const accessToken = generateAccessToken({ id: user.id, role: user.role, tokenVersion: user.tokenVersion, permissions: user.permissions });
    const refreshToken = generateRefreshToken({ id: user.id, tokenVersion: user.tokenVersion });

    user.refreshToken = await bcrypt.hash(refreshToken, 10);
    if (user.role === 'admin') {
      user.mustChangePassword = false;
    }
    await user.save();

    sendSuccess(res, 200, 'Login successful', {
      user: sanitizeUser(user),
      accessToken,
      refreshToken,
    });
  } catch (error) {
    next(error);
  }
};

export const refresh = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;

    let decoded;
    try {
      decoded = verifyToken(refreshToken, process.env.JWT_REFRESH_SECRET);
    } catch {
      return next(new AppError('Invalid or expired refresh token. Please log in again.', 401));
    }

    const user = await User.scope('withSecrets').findByPk(decoded.id);
    if (!user || !user.isActive || !user.refreshToken) {
      return next(new AppError('Session not found. Please log in again.', 401));
    }

    if (decoded.tokenVersion !== undefined && user.tokenVersion !== decoded.tokenVersion) {
      return next(new AppError('Token revoked. Please log in again.', 401));
    }

    const isValid = await bcrypt.compare(refreshToken, user.refreshToken);
    if (!isValid) {
      return next(new AppError('Refresh token mismatch. Please log in again.', 401));
    }

    const newAccessToken = generateAccessToken({ id: user.id, role: user.role, tokenVersion: user.tokenVersion, permissions: user.permissions });
    const newRefreshToken = generateRefreshToken({ id: user.id, tokenVersion: user.tokenVersion });

    user.refreshToken = await bcrypt.hash(newRefreshToken, 10);
    await user.save();

    sendSuccess(res, 200, 'Tokens refreshed successfully', {
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
    });
  } catch (error) {
    next(error);
  }
};

export const getMe = async (req, res, next) => {
  try {
    sendSuccess(res, 200, 'Profile fetched successfully', { user: req.user });
  } catch (error) {
    next(error);
  }
};

export const resetPassword = async (req, res, next) => {
  try {
    const { password } = req.body;

    const user = await User.scope('withSecrets').findByPk(req.user.id);
    if (!user) {
      return next(new AppError('User not found', 404));
    }

    user.password = password;
    user.mustChangePassword = false;
    user.tokenVersion += 1;

    const accessToken = generateAccessToken({
      id: user.id,
      role: user.role,
      tokenVersion: user.tokenVersion,
      permissions: user.permissions,
    });
    const refreshToken = generateRefreshToken({ id: user.id, tokenVersion: user.tokenVersion });
    user.refreshToken = await bcrypt.hash(refreshToken, 10);
    await user.save();

    sendSuccess(res, 200, 'Password updated successfully', {
      user: sanitizeUser(user),
      accessToken,
      refreshToken,
    });
  } catch (error) {
    next(error);
  }
};

export const adminResetPassword = async (req, res, next) => {
  try {
    const { userId, password } = req.body;

    const user = await User.scope('withSecrets').findByPk(userId);
    if (!user) {
      return next(new AppError('User not found', 404));
    }

    user.password = password;
    user.mustChangePassword = false;
    user.tokenVersion += 1;
    user.refreshToken = null;
    await user.save();

    sendSuccess(res, 200, 'Password updated successfully. The user will need to log in again.');
  } catch (error) {
    next(error);
  }
};

export const logout = async (req, res, next) => {
  try {
    const user = await User.scope('withSecrets').findByPk(req.user.id);
    if (!user) {
      return next(new AppError('User not found', 404));
    }

    user.tokenVersion += 1;
    user.refreshToken = null;
    await user.save();

    sendSuccess(res, 200, 'Logged out successfully. All tokens revoked.');
  } catch (error) {
    next(error);
  }
};
