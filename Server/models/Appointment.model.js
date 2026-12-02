import { DataTypes } from 'sequelize';
import { sequelize } from '../config/sequelize.js';

export const VALID_TIME_SLOTS = [
  '09:00', '09:30', '10:00', '10:30', '11:00', '11:30',
  '12:00', '12:30', '13:00', '13:30', '14:00', '14:30',
  '15:00', '15:30', '16:00', '16:30', '17:00', '17:30',
  '18:00', '18:30', '19:00', '19:30', '20:00', '20:30',
  '21:00',
];

const Appointment = sequelize.define('Appointment', {
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true,
  },
  customerId: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  serviceId: {
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  staffId: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  bookingDate: {
    type: DataTypes.DATEONLY,
    allowNull: false,
  },
  slotTime: {
    type: DataTypes.STRING(5),
    allowNull: false,
    validate: {
      isIn: { args: [VALID_TIME_SLOTS], msg: `Time slot must be one of: ${VALID_TIME_SLOTS.join(', ')}` },
    },
  },
  status: {
    type: DataTypes.ENUM('scheduled', 'completed', 'cancelled', 'no-show'),
    defaultValue: 'scheduled',
  },
  duration: {
    type: DataTypes.INTEGER,
    allowNull: true,
    comment: 'Duration in minutes. Falls back to service duration if null.',
  },
  notes: {
    type: DataTypes.STRING(300),
  },
}, {
  tableName: 'appointments',
  underscored: true,
  indexes: [
    { name: 'appointments_staff_booking_slot', fields: ['staff_id', 'booking_date', 'slot_time'] },
    { fields: ['customer_id', 'booking_date'] },
    { fields: ['booking_date', 'status'] },
  ],
});

export default Appointment;
