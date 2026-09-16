import { DataTypes } from 'sequelize';
import { sequelize } from '../config/sequelize.js';

const MembershipPlan = sequelize.define('MembershipPlan', {
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true,
  },
  name: {
    type: DataTypes.STRING(100),
    allowNull: false,
    validate: {
      notEmpty: { msg: 'Plan name is required' },
    },
  },
  price: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: false,
    defaultValue: 0,
    validate: {
      min: { args: [0], msg: 'Price cannot be negative' },
    },
  },
  sessionRule: {
    type: DataTypes.ENUM('fixed', 'unlimited'),
    defaultValue: 'fixed',
  },
  sessionsCount: {
    type: DataTypes.INTEGER,
    allowNull: true,
    validate: {
      min: { args: [0], msg: 'Session count cannot be negative' },
    },
  },
  validityRule: {
    type: DataTypes.ENUM('duration', 'no_expiry'),
    defaultValue: 'duration',
  },
  validityValue: {
    type: DataTypes.INTEGER,
    allowNull: true,
    validate: {
      min: { args: [0], msg: 'Validity value cannot be negative' },
    },
  },
  validityUnit: {
    type: DataTypes.ENUM('Days', 'Weeks', 'Months', 'Years'),
    allowNull: true,
  },
  scopeRule: {
    type: DataTypes.ENUM('all', 'specific'),
    defaultValue: 'all',
  },
  activities: {
    type: DataTypes.TEXT,
    defaultValue: '[]',
  },
  status: {
    type: DataTypes.ENUM('Active', 'Draft', 'Archived'),
    defaultValue: 'Draft',
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
}, {
  tableName: 'membership_plans',
  underscored: true,
});

export default MembershipPlan;
