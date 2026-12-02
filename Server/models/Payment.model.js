import { DataTypes } from 'sequelize';
import { sequelize } from '../config/sequelize.js';

const Payment = sequelize.define('Payment', {
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true,
  },
  invoiceId: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  paymentMode: {
    type: DataTypes.ENUM('UPI', 'Cash', 'Card', 'NetBanking', 'Cheque'),
    allowNull: false,
    validate: {
      notEmpty: { msg: 'Payment mode is required' },
    },
  },
  amount: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: false,
    validate: {
      min: { args: [0], msg: 'Amount cannot be negative' },
    },
  },
}, {
  tableName: 'payments',
  underscored: true,
  indexes: [
    { fields: ['invoice_id'] },
  ],
});

export default Payment;
