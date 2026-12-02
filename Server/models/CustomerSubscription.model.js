import { DataTypes } from 'sequelize';
import { sequelize } from '../config/sequelize.js';

const CustomerSubscription = sequelize.define('CustomerSubscription', {
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true,
  },
  customerId: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  planId: {
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  planName: {
    type: DataTypes.STRING(100),
    allowNull: false,
  },
  startDate: {
    type: DataTypes.DATEONLY,
    allowNull: false,
  },
  endDate: {
    type: DataTypes.DATEONLY,
    allowNull: true,
  },
  amountPaid: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: false,
    defaultValue: 0,
    validate: {
      min: { args: [0], msg: 'Amount cannot be negative' },
    },
  },
  paymentMethod: {
    type: DataTypes.STRING(30),
    defaultValue: 'Card',
  },
  sessionsTotal: {
    type: DataTypes.DECIMAL(5, 1),
    allowNull: false,
    defaultValue: 0.0,
    validate: {
      min: { args: [0], msg: 'Total sessions cannot be negative' },
    },
  },
  sessionsUsed: {
    type: DataTypes.DECIMAL(5, 1),
    allowNull: false,
    defaultValue: 0.0,
    validate: {
      min: { args: [0], msg: 'Used sessions cannot be negative' },
    },
  },
  status: {
    type: DataTypes.ENUM('Active', 'Expired', 'Exhausted', 'Cancelled'),
    defaultValue: 'Active',
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
}, {
  tableName: 'customer_subscriptions',
  underscored: true,
  indexes: [
    { fields: ['customer_id'] },
    { fields: ['plan_id'] },
  ],
});

export default CustomerSubscription;