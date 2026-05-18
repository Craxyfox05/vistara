import { DataTypes } from 'sequelize';
import { sequelize } from '../config/sequelize.js';

const InvoiceServiceItem = sequelize.define('InvoiceServiceItem', {
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true,
  },
  invoiceId: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  name: {
    type: DataTypes.STRING(100),
    allowNull: false,
    validate: {
      notEmpty: { msg: 'Service name is required' },
    },
  },
  price: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    validate: {
      min: { args: [0], msg: 'Price cannot be negative' },
    },
  },
  quantity: {
    type: DataTypes.INTEGER,
    defaultValue: 1,
    validate: {
      min: { args: [1], msg: 'Quantity must be at least 1' },
    },
  },
}, {
  tableName: 'invoice_service_items',
  underscored: true,
});

export default InvoiceServiceItem;
