import User from '../models/User.model.js';
import AppError from '../utils/AppError.js';
import { sendSuccess } from '../utils/apiResponse.js';

const ALL_PERMISSIONS = [
  { id: 'dashboard:view', label: 'View Dashboard' },
  { id: 'appointments:manage', label: 'Manage Appointments' },
  { id: 'customers:manage', label: 'Manage Customers' },
  { id: 'services:manage', label: 'Manage Services' },
  { id: 'invoices:create', label: 'Create Invoices' },
  { id: 'invoices:view', label: 'View Invoices' },
  { id: 'reports:view', label: 'View Reports' },
  { id: 'staff:manage', label: 'Manage Staff' },
  { id: 'attendance:manage', label: 'Manage Attendance' },
  { id: 'employee:register', label: 'Register Employees' },
  { id: 'permissions:manage', label: 'Manage Permissions' },
];

export const getPermissions = (req, res) => {
  sendSuccess(res, 200, 'Permissions list', { permissions: ALL_PERMISSIONS });
};

export const getUsersWithPermissions = async (req, res, next) => {
  try {
    const users = await User.findAll({
      attributes: ['id', 'name', 'email', 'role', 'permissions', 'isActive'],
      order: [['name', 'ASC']],
    });
    sendSuccess(res, 200, 'Users with permissions', { users });
  } catch (error) {
    next(error);
  }
};

export const updateUserPermissions = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { permissions } = req.body;

    if (!Array.isArray(permissions)) {
      return next(new AppError('permissions must be an array of strings', 400));
    }

    const user = await User.findByPk(id);
    if (!user) {
      return next(new AppError('User not found', 404));
    }

    const validIds = ALL_PERMISSIONS.map((p) => p.id);
    const invalid = permissions.filter((p) => !validIds.includes(p));
    if (invalid.length) {
      return next(new AppError(`Invalid permissions: ${invalid.join(', ')}`, 400));
    }

    user.permissions = permissions;
    await user.save({ fields: ['permissions'] });

    sendSuccess(res, 200, 'Permissions updated', { user: { id: user.id, name: user.name, email: user.email, role: user.role, permissions: user.permissions } });
  } catch (error) {
    next(error);
  }
};
