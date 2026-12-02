import { DataTypes } from 'sequelize';
import { sequelize } from '../config/sequelize.js';

const Staff = sequelize.define('Staff', {
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true,
  },
  name: {
    type: DataTypes.STRING(100),
    allowNull: false,
    validate: {
      notEmpty: { msg: 'Staff name is required' },
    },
  },
  email: {
    type: DataTypes.STRING,
    validate: {
      isEmail: { msg: 'Please provide a valid email address' },
    },
  },
  phone: {
    type: DataTypes.STRING(20),
  },
  role: {
    type: DataTypes.STRING(50),
    allowNull: false,
    validate: {
      notEmpty: { msg: 'Staff role is required' },
    },
  },
  specialization: {
    type: DataTypes.TEXT,
    defaultValue: '[]',
    get() {
      const raw = this.getDataValue('specialization');
      return raw ? JSON.parse(raw) : [];
    },
    set(value) {
      this.setDataValue('specialization', JSON.stringify(value || []));
    },
  },
  commission: {
    type: DataTypes.DECIMAL(5, 2),
    defaultValue: 0,
    validate: {
      min: { args: [0], msg: 'Commission cannot be negative' },
      max: { args: [100], msg: 'Commission percentage cannot exceed 100' },
    },
  },
  totalServicesCompleted: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
  },
  totalRevenue: {
    type: DataTypes.DECIMAL(12, 2),
    defaultValue: 0,
  },
  averageRating: {
    type: DataTypes.DECIMAL(3, 2),
    defaultValue: 0,
    validate: {
      min: 0,
      max: 5,
    },
  },
  totalAppointments: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
  userId: {
    type: DataTypes.INTEGER,
    unique: { msg: 'This user is already linked to a staff profile' },
  },
}, {
  tableName: 'staff',
  underscored: true,
  indexes: [
    { fields: ['name'], type: 'FULLTEXT' },
    { fields: ['is_active'] },
  ],
});

export default Staff;
