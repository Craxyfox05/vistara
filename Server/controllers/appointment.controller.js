import { Op } from 'sequelize';
import Appointment from '../models/Appointment.model.js';
import Customer from '../models/Customer.model.js';
import Staff from '../models/Staff.model.js';
import AppError from '../utils/AppError.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { getPagination, parseFieldSelect } from '../utils/paginate.js';

export const bookAppointment = async (req, res, next) => {
  try {
    const { customerId, serviceId, staffId, bookingDate, slotTime, notes } = req.body;

    const [customer, staff] = await Promise.all([
      Customer.findByPk(customerId),
      Staff.findByPk(staffId),
    ]);

    if (!customer) {return next(new AppError('Customer not found', 404));}
    if (!customer.isActive) {return next(new AppError('Cannot book for deactivated customer', 400));}
    if (!staff) {return next(new AppError('Staff member not found', 404));}
    if (!staff.isActive) {return next(new AppError('Cannot book with deactivated staff member', 400));}

    const conflict = await Appointment.findOne({
      where: {
        staffId,
        slotTime,
        bookingDate,
        status: { [Op.ne]: 'cancelled' },
      },
    });

    if (conflict) {
      return next(
        new AppError(
          `Staff member is already booked at ${slotTime} on ${bookingDate}. Please choose a different time slot.`,
          409,
        ),
      );
    }

    const appointment = await Appointment.create({
      customerId,
      serviceId,
      staffId,
      bookingDate,
      slotTime,
      notes,
    });

    await Staff.increment('totalAppointments', { by: 1, where: { id: staffId } });

    const populated = await Appointment.findByPk(appointment.id, {
      include: [
        { association: 'customer', attributes: ['name', 'mobile'] },
        { association: 'staff', attributes: ['name', 'role'] },
      ],
    });

    sendSuccess(res, 201, 'Appointment booked successfully', { appointment: populated });
  } catch (error) {
    if (error.name === 'SequelizeUniqueConstraintError') {
      return next(
        new AppError('This time slot is already booked for this staff member.', 409),
      );
    }
    next(error);
  }
};

export const getAppointments = async (req, res, next) => {
  try {
    const { offset, limit, buildMeta } = getPagination(req.query);
    const fieldSelect = parseFieldSelect(req.query.select);

    const where = {};

    if (req.query.startDate || req.query.endDate) {
      where.bookingDate = {};
      if (req.query.startDate) {where.bookingDate[Op.gte] = req.query.startDate;}
      if (req.query.endDate) {where.bookingDate[Op.lte] = req.query.endDate;}
    } else if (req.query.bookingDate) {
      where.bookingDate = req.query.bookingDate;
    }

    if (req.query.staffId) {where.staffId = req.query.staffId;}
    if (req.query.customerId) {where.customerId = req.query.customerId;}
    if (req.query.status) {where.status = req.query.status;}

    const { count, rows } = await Appointment.findAndCountAll({
      where,
      attributes: fieldSelect || undefined,
      include: [
        { association: 'customer', attributes: ['name', 'mobile'] },
        { association: 'staff', attributes: ['name', 'role'] },
      ],
      offset,
      limit,
      order: [['bookingDate', 'ASC'], ['slotTime', 'ASC']],
    });

    sendSuccess(
      res,
      200,
      'Appointments fetched successfully',
      { appointments: rows },
      buildMeta(count),
    );
  } catch (error) {
    next(error);
  }
};

export const getAppointment = async (req, res, next) => {
  try {
    const appointment = await Appointment.findByPk(req.params.id, {
      include: [
        { association: 'customer', attributes: ['name', 'mobile', 'email', 'membership'] },
        { association: 'staff', attributes: ['name', 'role', 'phone'] },
      ],
    });

    if (!appointment) {return next(new AppError('Appointment not found', 404));}

    sendSuccess(res, 200, 'Appointment fetched successfully', { appointment });
  } catch (error) {
    next(error);
  }
};

const VALID_STATUS_TRANSITIONS = {
  scheduled: ['completed', 'cancelled', 'no-show'],
  'no-show': ['scheduled'],
  completed: [],
  cancelled: [],
};

export const updateAppointment = async (req, res, next) => {
  try {
    const appointment = await Appointment.findByPk(req.params.id);
    if (!appointment) {return next(new AppError('Appointment not found', 404));}

    if (req.body.status && req.body.status !== appointment.status) {
      const allowed = VALID_STATUS_TRANSITIONS[appointment.status] || [];
      if (!allowed.includes(req.body.status)) {
        return next(
          new AppError(
            `Cannot change status from '${appointment.status}' to '${req.body.status}'. Allowed transitions: ${allowed.join(', ') || 'none'}.`,
            422,
          ),
        );
      }
    }

    await appointment.update(req.body);

    const updated = await Appointment.findByPk(req.params.id, {
      include: [
        { association: 'customer', attributes: ['name', 'mobile'] },
        { association: 'staff', attributes: ['name', 'role'] },
      ],
    });

    sendSuccess(res, 200, 'Appointment updated successfully', { appointment: updated });
  } catch (error) {
    if (error.name === 'SequelizeUniqueConstraintError') {
      return next(new AppError('This time slot is already booked for the selected staff.', 409));
    }
    next(error);
  }
};

export const cancelAppointment = async (req, res, next) => {
  try {
    const appointment = await Appointment.findByPk(req.params.id);
    if (!appointment) {return next(new AppError('Appointment not found', 404));}

    if (appointment.status === 'cancelled') {
      return next(new AppError('Appointment is already cancelled', 400));
    }

    appointment.status = 'cancelled';
    await appointment.save();

    await Staff.decrement('totalAppointments', { by: 1, where: { id: appointment.staffId } });

    sendSuccess(res, 200, 'Appointment cancelled successfully', {
      appointment: { id: appointment.id, status: appointment.status },
    });
  } catch (error) {
    next(error);
  }
};
