import { DataTypes } from 'sequelize';
import { sequelize } from '../config/sequelize.js';

const MembershipSetting = sequelize.define('MembershipSetting', {
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true,
  },
  deductOnNoShow: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: true,
  },
  deductTrigger: {
    type: DataTypes.ENUM('completion', 'booking'),
    defaultValue: 'completion',
  },
  blockNonCoveredActivities: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: false,
  },
  refundPolicyNote: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
}, {
  tableName: 'membership_settings',
  underscored: true,
});

export default MembershipSetting;
