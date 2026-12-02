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
    field: 'customer_id',
    allowNull: true,
  },
  staffId: {
    type: DataTypes.INTEGER,
    field: 'staff_id',
    allowNull: true,
  },
  guestCustomerName: {
    type: DataTypes.STRING(100),
    field: 'guest_customer_name',
    allowNull: true,
  },
  guestCustomerMobile: {
    type: DataTypes.STRING(20),
    field: 'guest_customer_mobile',
    allowNull: true,
  },
  bookingId: {
    type: DataTypes.INTEGER,
    field: 'booking_id',
    allowNull: true,
  },
  invoiceNumber: {
    type: DataTypes.STRING(20),
    field: 'invoice_number',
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
    field: 'total_amount',
    defaultValue: 0,
  },
  discount: {
    type: DataTypes.DECIMAL(12, 2),
    defaultValue: 0,
  },
  finalAmount: {
    type: DataTypes.DECIMAL(12, 2),
    field: 'final_amount',
    defaultValue: 0,
  },
  paymentMode: {
    type: DataTypes.ENUM('UPI', 'Cash', 'Card', 'NetBanking', 'Cheque'),
    field: 'payment_mode',
    allowNull: false,
  },
  paymentStatus: {
    type: DataTypes.ENUM('pending', 'paid', 'partial'),
    field: 'payment_status',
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
    field: 'created_by',
    allowNull: true,
  },
}, {
  tableName: 'invoices',
  underscored: true,
  timestamps: true,
  createdAt: 'created_at', // Maps to MySQL created_at
  updatedAt: 'updated_at', // Maps to MySQL updated_at
  indexes: [
    { fields: ['customer_id', 'date'] },
    { fields: ['staff_id'] },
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