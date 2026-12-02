import { DataTypes } from 'sequelize';
import { sequelize } from '../config/sequelize.js';

const Inventory = sequelize.define('Inventory', {
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true,
  },
  productName: {
    type: DataTypes.STRING(150),
    allowNull: false,
    unique: { msg: 'Product with this name already exists' },
    validate: {
      notEmpty: { msg: 'Product name is required' },
    },
  },
  quantity: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0,
    validate: {
      min: { args: [0], msg: 'Quantity cannot be negative' },
    },
  },
  unit: {
    type: DataTypes.STRING(20),
    defaultValue: 'pcs',
  },
  supplier: {
    type: DataTypes.STRING(150),
  },
  costPrice: {
    type: DataTypes.DECIMAL(10, 2),
    validate: {
      min: { args: [0], msg: 'Cost price cannot be negative' },
    },
  },
  lowStockThreshold: {
    type: DataTypes.INTEGER,
    defaultValue: 10,
    validate: {
      min: { args: [0], msg: 'Low stock threshold cannot be negative' },
    },
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
}, {
  tableName: 'inventory',
  underscored: true,
  indexes: [
    { fields: ['product_name'], type: 'FULLTEXT' },
    { fields: ['quantity'] },
  ],
});

export default Inventory;
