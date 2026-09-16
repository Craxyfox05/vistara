import { DataTypes } from 'sequelize';
import { sequelize } from '../config/sequelize.js';

const ServiceStaff = sequelize.define('ServiceStaff', {
  serviceId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    primaryKey: true,
  },
  staffId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    primaryKey: true,
  },
}, {
  tableName: 'service_providers',
  underscored: true,
  timestamps: false,
});

export default ServiceStaff;
