import { DataTypes } from 'sequelize';
import bcrypt from 'bcryptjs';
import { sequelize } from '../config/sequelize.js';

const ADMIN_PERMISSIONS = [
  'dashboard:view', 'appointments:manage', 'customers:manage', 'services:manage',
  'invoices:create', 'invoices:view', 'reports:view', 'staff:manage',
  'attendance:manage', 'employee:register', 'permissions:manage',
];

const STAFF_PERMISSIONS = [
  'dashboard:view', 'appointments:manage', 'customers:manage', 'services:manage',
  'invoices:create', 'invoices:view', 'attendance:manage',
];

const User = sequelize.define('User', {
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true,
  },
  name: {
    type: DataTypes.STRING(100),
    allowNull: false,
    validate: {
      notEmpty: { msg: 'Name is required' },
    },
  },
  email: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: { msg: 'An account with this email already exists' },
    validate: {
      isEmail: { msg: 'Please provide a valid email address' },
    },
  },
  phone: {
    type: DataTypes.STRING(20),
    validate: {
      is: { args: /^[0-9+\-\s()]{7,15}$/, msg: 'Please provide a valid phone number' },
    },
  },
  password: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  role: {
    type: DataTypes.ENUM('admin', 'staff'),
    defaultValue: 'staff',
  },
  permissions: {
    type: DataTypes.TEXT,
    defaultValue: '[]',
    get() {
      const raw = this.getDataValue('permissions');
      return raw ? JSON.parse(raw) : [];
    },
    set(val) {
      this.setDataValue('permissions', JSON.stringify(val || []));
    },
  },
  refreshToken: {
    type: DataTypes.STRING,
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
  tokenVersion: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
  },
  mustChangePassword: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
}, {
  tableName: 'users',
  underscored: true,
  defaultScope: {
    attributes: { exclude: ['password', 'refreshToken'] },
  },
  scopes: {
    withSecrets: {
      attributes: { include: ['password', 'refreshToken', 'tokenVersion'] },
    },
  },
});

export const defaultPermissionsForRole = (role) =>
  role === 'admin' ? [...ADMIN_PERMISSIONS] : [...STAFF_PERMISSIONS];

User.beforeSave(async (user) => {
  if (user.changed('password')) {
    user.password = await bcrypt.hash(user.password, 12);
  }
});

User.prototype.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

export default User;
