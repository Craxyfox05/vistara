import { DataTypes } from 'sequelize';
import { sequelize } from '../config/sequelize.js';

const Invoice = sequelize.define('Invoice', {
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true,
  },
  customerId: {
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  guestCustomerName: {
    type: DataTypes.STRING(100),
    allowNull: true,
  },
  guestCustomerMobile: {
    type: DataTypes.STRING(20),
    allowNull: true,
  },
  bookingId: {
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  invoiceNumber: {
    type: DataTypes.STRING(20),
    unique: true,
  },
  amount: {
    type: DataTypes.DECIMAL(12, 2),
    defaultValue: 0,
  },
  tax: {
    type: DataTypes.DECIMAL(12, 2),
    defaultValue: 0,
  },
  totalAmount: {
    type: DataTypes.DECIMAL(12, 2),
    defaultValue: 0,
  },
  discount: {
    type: DataTypes.DECIMAL(12, 2),
    defaultValue: 0,
    validate: {
      min: { args: [0], msg: 'Discount cannot be negative' },
    },
  },
  finalAmount: {
    type: DataTypes.DECIMAL(12, 2),
    defaultValue: 0,
  },
  paymentMode: {
    type: DataTypes.ENUM('UPI', 'Cash', 'Card', 'NetBanking', 'Cheque'),
    allowNull: false,
    validate: {
      notEmpty: { msg: 'Payment mode is required' },
    },
  },
  paymentStatus: {
    type: DataTypes.ENUM('pending', 'paid', 'partial'),
    defaultValue: 'paid',
  },
  date: {
    type: DataTypes.DATEONLY,
    defaultValue: DataTypes.NOW,
  },
  notes: {
    type: DataTypes.STRING(300),
  },
  createdBy: {
    type: DataTypes.INTEGER,
  },
}, {
  tableName: 'invoices',
  underscored: true,
  indexes: [
    { fields: ['customer_id', 'date'] },
    { fields: ['date'] },
    { fields: ['invoice_number'] },
  ],
});

Invoice.beforeCreate(async (invoice) => {
  if (!invoice.invoiceNumber) {
    const date = new Date();
    const datePart = `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}`;
    const random = Math.random().toString(36).substring(2, 7).toUpperCase();
    invoice.invoiceNumber = `INV-${datePart}-${random}`;
  }
});

export default Invoice;
