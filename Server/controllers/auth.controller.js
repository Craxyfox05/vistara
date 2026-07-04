import bcrypt from 'bcryptjs';
import User from '../models/User.model.js';
import AppError from '../utils/AppError.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { generateAccessToken, generateRefreshToken, verifyToken } from '../utils/generateTokens.js';

const sanitizeUser = (user) => {
  const obj = user.toJSON();
  delete obj.password;
  delete obj.refreshToken;
  delete obj.tokenVersion;
  return obj;
};

export const register = async (req, res, next) => {
  try {
    const { name, email, phone, password, role } = req.body;

    const existing = await User.findOne({ where: { email } });
    if (existing) {
      return next(new AppError('An account with this email already exists.', 409));
    }

    const user = await User.create({ name, email, phone, password, role, mustChangePassword: role !== 'admin' });

    const accessToken = generateAccessToken({ id: user.id, role: user.role, tokenVersion: user.tokenVersion });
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

    const user = await User.scope('withSecrets').findOne({ where: { email, isActive: true } });
    if (!user || !(await user.comparePassword(password))) {
      return next(new AppError('Invalid email or password.', 401));
    }

    const accessToken = generateAccessToken({ id: user.id, role: user.role, tokenVersion: user.tokenVersion });
    const refreshToken = generateRefreshToken({ id: user.id, tokenVersion: user.tokenVersion });

    user.refreshToken = await bcrypt.hash(refreshToken, 10);
    await user.save();

    if (user.role === 'admin') {
      user.mustChangePassword = false;
    }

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
    if (!user || !user.refreshToken) {
      return next(new AppError('Session not found. Please log in again.', 401));
    }

    if (decoded.tokenVersion !== undefined && user.tokenVersion !== decoded.tokenVersion) {
      return next(new AppError('Token revoked. Please log in again.', 401));
    }

    const isValid = await bcrypt.compare(refreshToken, user.refreshToken);
    if (!isValid) {
      return next(new AppError('Refresh token mismatch. Please log in again.', 401));
    }

    const newAccessToken = generateAccessToken({ id: user.id, role: user.role, tokenVersion: user.tokenVersion });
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
    user.refreshToken = null;
    await user.save();

    sendSuccess(res, 200, 'Password updated successfully. Please log in again.');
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
