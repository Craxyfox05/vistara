import { DataTypes } from 'sequelize';
import { sequelize } from '../config/sequelize.js';

const CustomerServiceHistory = sequelize.define('CustomerServiceHistory', {
  customerId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    primaryKey: true,
  },
  invoiceId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    primaryKey: true,
  },
}, {
  tableName: 'customer_service_history',
  underscored: true,
  timestamps: false,
});

export default CustomerServiceHistory;
