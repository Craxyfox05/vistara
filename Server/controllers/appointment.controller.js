import { Op } from 'sequelize';
import Appointment from '../models/Appointment.model.js';
import Customer from '../models/Customer.model.js';
import Staff from '../models/Staff.model.js';
import Service from '../models/Service.model.js';
import AppError from '../utils/AppError.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { getPagination, parseFieldSelect } from '../utils/paginate.js';
import { autoDeductForCustomer, findActiveSubscriptions, getMembershipSettings, subscriptionCoversService } from '../utils/membershipRules.js';

export const bookAppointment = async (req, res, next) => {
  try {
    const { customerId, serviceId, staffId, bookingDate, slotTime, duration, notes } = req.body;

    const [customer, staff] = await Promise.all([
      Customer.findByPk(customerId),
      Staff.findByPk(staffId),
    ]);

    if (!customer) { return next(new AppError('Customer not found', 404)); }
    if (!customer.isActive) { return next(new AppError('Cannot book for deactivated customer', 400)); }
    if (!staff) { return next(new AppError('Staff member not found', 404)); }
    if (!staff.isActive) { return next(new AppError('Cannot book with deactivated staff member', 400)); }

    const settings = await getMembershipSettings();

    if (settings.blockNonCoveredActivities && serviceId) {
      const activeSubs = await findActiveSubscriptions(customerId);
      if (activeSubs.length) {
        const anyCovers = activeSubs.some((s) => subscriptionCoversService(s, serviceId));
        if (!anyCovers) {
          return next(
            new AppError(
              'This service is not covered by the active membership plan for this customer. Please book it as a retail transaction instead.',
              409,
            ),
          );
        }
      }
    }

    const slotToMinutes = (t) => {
      const [h, m] = t.split(':').map(Number);
      return h * 60 + m;
    };

    const proposedDuration = duration || (serviceId ? (await Service.findByPk(serviceId))?.duration : null) || 30;
    const proposedStart = slotToMinutes(slotTime);
    const proposedEnd = proposedStart + proposedDuration;

    const existingAppointments = await Appointment.findAll({
      where: {
        staffId,
        bookingDate,
        status: 'scheduled',
      },
    });

    const existingSvcIds = [...new Set(existingAppointments.filter(a => a.serviceId && !a.duration).map(a => a.serviceId))];
    const svcDurationMap = existingSvcIds.length
      ? Object.fromEntries((await Service.findAll({ where: { id: existingSvcIds }, attributes: ['id', 'duration'] })).map(s => [s.id, s.duration]))
      : {};

    const customerAppointments = await Appointment.findAll({
      where: {
        customerId,
        bookingDate,
        status: 'scheduled',
      },
    });

    const customerConflict = customerAppointments.find((a) => {
      const existingStart = slotToMinutes(a.slotTime);
      const existingDuration = a.duration || (a.serviceId ? svcDurationMap[a.serviceId] : null) || 30;
      const existingEnd = existingStart + existingDuration;
      return existingStart < proposedEnd && existingEnd > proposedStart;
    });

    if (customerConflict) {
      return next(
        new AppError(
          `This customer already has an appointment at ${customerConflict.slotTime} on ${bookingDate}. Please choose a different time.`,
          409,
        ),
      );
    }

    const staffConflict = existingAppointments.find((a) => {
      const existingStart = slotToMinutes(a.slotTime);
      const existingDuration = a.duration || (a.serviceId ? svcDurationMap[a.serviceId] : null) || 30;
      const existingEnd = existingStart + existingDuration;
      return existingStart < proposedEnd && existingEnd > proposedStart;
    });

    if (staffConflict) {
      return next(
        new AppError(
          `Staff member is already booked from ${staffConflict.slotTime} on ${bookingDate}. Please choose a different time or staff.`,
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
      duration,
      notes,
    });

    await Staff.increment('totalAppointments', { by: 1, where: { id: staffId } });

    let membershipAction = null;
    if (settings.deductTrigger === 'booking') {
      let serviceName = null;
      if (serviceId) {
        const svc = await Service.findByPk(serviceId);
        serviceName = svc?.serviceName || null;
      }
      const deduction = await autoDeductForCustomer(customerId, {
        serviceId,
        appointmentId: appointment.id,
        serviceName,
        authorizedBy: req.user?.name,
      });
      if (deduction.deducted) {
        membershipAction = {
          type: 'deduct',
          reason: 'booking',
          subscriptionId: deduction.usage.subscriptionId,
        };
      }
    }

    const populated = await Appointment.findByPk(appointment.id, {
      include: [
        { association: 'customer', attributes: ['name', 'mobile'] },
        { association: 'staff', attributes: ['name', 'role'] },
      ],
    });

    sendSuccess(res, 201, 'Appointment booked successfully', {
      appointment: populated,
      ...(membershipAction ? { membershipAction } : {}),
    });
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
      if (req.query.startDate) { where.bookingDate[Op.gte] = req.query.startDate; }
      if (req.query.endDate) { where.bookingDate[Op.lte] = req.query.endDate; }
    } else if (req.query.bookingDate) {
      where.bookingDate = req.query.bookingDate;
    }

    if (req.query.staffId) { where.staffId = req.query.staffId; }
    if (req.query.customerId) { where.customerId = req.query.customerId; }
    if (req.query.status) { where.status = req.query.status; }

    // Supports req.query.all=true or high custom limits to prevent hardcoded 10-item cap
    const isAll = req.query.all === 'true' || req.query.all === true;
    const requestedLimit = parseInt(req.query.limit, 10);
    const finalLimit = isAll ? undefined : (requestedLimit || limit || 1000);
    const finalOffset = isAll ? undefined : offset;

    const { count, rows } = await Appointment.findAndCountAll({
      where,
      attributes: fieldSelect || undefined,
      include: [
        { association: 'customer', attributes: ['name', 'mobile'] },
        { association: 'staff', attributes: ['name', 'role'] },
        { association: 'serviceDetail', attributes: ['serviceName'] },
      ],
      offset: finalOffset,
      limit: finalLimit,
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

    if (!appointment) { return next(new AppError('Appointment not found', 404)); }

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
    if (!appointment) { return next(new AppError('Appointment not found', 404)); }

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

    if (req.body.staffId !== undefined) {
      const staff = await Staff.findByPk(req.body.staffId);
      if (!staff) { return next(new AppError('Staff member not found', 404)); }
      if (!staff.isActive) { return next(new AppError('Cannot assign a deactivated staff member', 400)); }
    }

    const prevStatus = appointment.status;
    await appointment.update(req.body);

    let membershipAction = null;
    const settings = await getMembershipSettings();
    const shouldDeduct =
      (req.body.status === 'no-show' && prevStatus === 'scheduled' && settings.deductOnNoShow) ||
      (req.body.status === 'completed' && prevStatus === 'scheduled' && settings.deductTrigger === 'completion');

    if (shouldDeduct) {
      let serviceName = null;
      if (appointment.serviceId) {
        const svc = await Service.findByPk(appointment.serviceId);
        serviceName = svc?.serviceName || null;
      }
      const deduction = await autoDeductForCustomer(appointment.customerId, {
        serviceId: appointment.serviceId,
        appointmentId: appointment.id,
        serviceName,
        authorizedBy: req.user?.name,
      });
      if (deduction.deducted) {
        membershipAction = {
          type: 'deduct',
          reason: 'booking',
          subscriptionId: deduction.usage.subscriptionId,
        };
      }
    }

    const updated = await Appointment.findByPk(req.params.id, {
      include: [
        { association: 'customer', attributes: ['name', 'mobile'] },
        { association: 'staff', attributes: ['name', 'role'] },
      ],
    });

    sendSuccess(res, 200, 'Appointment updated successfully', {
      appointment: updated,
      ...(membershipAction ? { membershipAction } : {}),
    });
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
    if (!appointment) { return next(new AppError('Appointment not found', 404)); }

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