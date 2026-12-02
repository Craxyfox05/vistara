import { DataTypes } from 'sequelize';
import { sequelize } from '../config/sequelize.js';

const Customer = sequelize.define('Customer', {
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true,
  },
  name: {
    type: DataTypes.STRING(100),
    allowNull: false,
    validate: {
      notEmpty: { msg: 'Customer name is required' },
    },
  },
  mobile: {
    type: DataTypes.STRING(20),
    allowNull: false,
    unique: true,
    validate: {
      notEmpty: { msg: 'Mobile number is required' },
      is: { args: /^[0-9+\-\s()]{7,15}$/, msg: 'Please provide a valid mobile number' },
    },
  },
  email: {
    type: DataTypes.STRING,
    unique: true,
    validate: {
      isEmail: { msg: 'Please provide a valid email address' },
    },
  },
  gender: {
    type: DataTypes.ENUM('male', 'female'),
    validate: {
      isIn: { args: [['male', 'female']], msg: 'Gender must be male or female' },
    },
  },
  address: {
    type: DataTypes.TEXT,
  },
  membership: {
    type: DataTypes.ENUM('new', 'regular', 'premium'),
    defaultValue: 'new',
  },
  notes: {
    type: DataTypes.STRING(500),
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
}, {
  tableName: 'customers',
  underscored: true,
  indexes: [
    { fields: ['name', 'mobile'], type: 'FULLTEXT' },
  ],
});

export default Customer;
