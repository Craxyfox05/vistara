import { DataTypes } from 'sequelize';
import { sequelize } from '../config/sequelize.js';

const SubscriptionUsage = sequelize.define('SubscriptionUsage', {
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true,
  },
  subscriptionId: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  appointmentId: {
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  serviceName: {
    type: DataTypes.STRING(150),
    allowNull: false,
  },
  duration: {
    type: DataTypes.STRING(20),
    allowNull: true,
  },
  consumedOn: {
    type: DataTypes.DATEONLY,
    allowNull: false,
  },
  authorizedBy: {
    type: DataTypes.STRING(100),
    allowNull: true,
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
}, {
  tableName: 'subscription_usages',
  underscored: true,
  indexes: [
    { fields: ['subscription_id'] },
  ],
});

export default SubscriptionUsage;
