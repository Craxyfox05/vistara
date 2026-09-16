import { DataTypes } from 'sequelize';
import { sequelize } from '../config/sequelize.js';

const StaffAttendance = sequelize.define('StaffAttendance', {
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true,
  },
  staffId: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  date: {
    type: DataTypes.DATEONLY,
    allowNull: false,
  },
  status: {
    type: DataTypes.ENUM('present', 'absent', 'half-day', 'leave'),
    allowNull: false,
  },
  checkIn: {
    type: DataTypes.STRING(5),
  },
  checkOut: {
    type: DataTypes.STRING(5),
  },
  approvalStatus: {
    type: DataTypes.ENUM('pending', 'approved', 'rejected'),
    defaultValue: 'pending',
  },
  notes: {
    type: DataTypes.STRING(200),
  },
}, {
  tableName: 'staff_attendances',
  underscored: true,
  indexes: [
    { unique: true, fields: ['staff_id', 'date'] },
  ],
});

export default StaffAttendance;
