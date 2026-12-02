import { DataTypes } from 'sequelize';
import { sequelize } from '../config/sequelize.js';

const Enquiry = sequelize.define('Enquiry', {
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true,
  },
  name: {
    type: DataTypes.STRING(100),
    allowNull: false,
    validate: {
      notEmpty: { msg: 'Prospect name is required' },
    },
  },
  mobile: {
    type: DataTypes.STRING(20),
    allowNull: false,
    validate: {
      notEmpty: { msg: 'Mobile number is required' },
      is: { args: /^[0-9+\-\s()]{7,15}$/, msg: 'Please provide a valid mobile number' },
    },
  },
  description: {
    type: DataTypes.TEXT,
  },
  status: {
    type: DataTypes.ENUM('pending', 'converted'),
    defaultValue: 'pending',
  },
  convertedCustomerId: {
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
}, {
  tableName: 'enquiries',
  underscored: true,
  indexes: [
    { fields: ['mobile'] },
    { fields: ['status'] },
  ],
});

export default Enquiry;
