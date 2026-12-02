import { Op } from 'sequelize';
import Staff from '../models/Staff.model.js';
import StaffAttendance from '../models/StaffAttendance.model.js';
import User from '../models/User.model.js';
import Service from '../models/Service.model.js';
import Invoice from '../models/Invoice.model.js';
import AppError from '../utils/AppError.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { getPagination, parseFieldSelect } from '../utils/paginate.js';
import { sequelize } from '../config/sequelize.js';

export const addStaff = async (req, res, next) => {
  try {
    const staff = await Staff.create(req.body);
    sendSuccess(res, 201, 'Staff member added successfully', { staff });
  } catch (error) {
    next(error);
  }
};

export const getStaff = async (req, res, next) => {
  try {
    const { offset, limit, buildMeta } = getPagination(req.query);
    const fieldSelect = parseFieldSelect(req.query.select);

    const where = {};

    if (req.query.isActive !== undefined) {
      where.isActive = req.query.isActive === 'true';
    } else {
      where.isActive = true;
    }

    if (req.query.search) {
      where.name = { [Op.like]: `%${req.query.search}%` };
    }

    if (req.query.role) {
      where.role = { [Op.like]: `%${req.query.role}%` };
    }

    const { count, rows } = await Staff.findAndCountAll({
      where,
      attributes: fieldSelect || { exclude: [] },
      offset,
      limit,
      order: [['name', 'ASC']],
    });

    sendSuccess(res, 200, 'Staff fetched successfully', { staff: rows }, buildMeta(count));
  } catch (error) {
    next(error);
  }
};

export const getStaffMember = async (req, res, next) => {
  try {
    const staff = await Staff.findByPk(req.params.id, {
      include: [
        { association: 'userAccount', attributes: ['name', 'email', 'role'] },
      ],
    });

    if (!staff) {return next(new AppError('Staff member not found', 404));}

    sendSuccess(res, 200, 'Staff member fetched successfully', { staff });
  } catch (error) {
    next(error);
  }
};

export const updateStaff = async (req, res, next) => {
  try {
    const staff = await Staff.findByPk(req.params.id);
    if (!staff) {return next(new AppError('Staff member not found', 404));}

    await staff.update(req.body);

    // Mirror active-status changes to the linked login account: a "removed"
    // staff member must no longer be able to sign in (isActive blocks login)
    // and bumping tokenVersion kills any session they already hold. This also
    // frees their email so it can be re-registered for a new hire later.
    if (req.body.isActive !== undefined && staff.userId) {
      const user = await User.findByPk(staff.userId);
      if (user) {
        user.isActive = req.body.isActive;
        if (!req.body.isActive) {
          user.tokenVersion += 1;
        }
        await user.save({ fields: ['isActive', 'tokenVersion'] });
      }
    }

    sendSuccess(res, 200, 'Staff member updated successfully', { staff });
  } catch (error) {
    next(error);
  }
};

export const deleteStaff = async (req, res, next) => {
  const t = await sequelize.transaction();
  try {
    const staff = await Staff.findByPk(req.params.id, { transaction: t });
    if (!staff) {
      await t.rollback();
      return next(new AppError('Staff member not found', 404));
    }

    const linkedUserId = staff.userId;

    if (linkedUserId) {
      // Reassign business records owned by this account so the hard delete
      // doesn't destroy financial/service history: invoices.created_by is
      // CASCADE (would delete the invoices) and services.created_by is
      // NO ACTION (would block the delete outright).
      await Service.update(
        { createdBy: req.user.id },
        { where: { createdBy: linkedUserId }, transaction: t },
      );
      await Invoice.update(
        { createdBy: req.user.id },
        { where: { createdBy: linkedUserId }, transaction: t },
      );
    }

    // Deleting the staff row cascades to appointments, service_providers and
    // staff_attendances; deleting the user row then cascades to nothing left.
    await staff.destroy({ transaction: t });
    if (linkedUserId) {
      await User.destroy({ where: { id: linkedUserId }, transaction: t });
    }

    await t.commit();
    sendSuccess(res, 200, 'Staff member deleted permanently.');
  } catch (error) {
    await t.rollback();
    next(error);
  }
};

export const markAttendance = async (req, res, next) => {
  try {
    const { date, status, checkIn, checkOut, notes } = req.body;
    const staff = await Staff.findByPk(req.params.id);
    if (!staff) {return next(new AppError('Staff member not found', 404));}

    const alreadyMarked = await StaffAttendance.findOne({
      where: { staffId: staff.id, date },
    });

    if (alreadyMarked) {
      const updates = {};
      if (checkIn !== undefined) { updates.checkIn = checkIn; }
      if (checkOut !== undefined) { updates.checkOut = checkOut; }
      if (status !== undefined) { updates.status = status; }
      if (notes !== undefined) { updates.notes = notes; }
      // Staff-submitted punches must always be re-verified by an admin.
      updates.approvalStatus = 'pending';
      await alreadyMarked.update(updates);
      return sendSuccess(res, 200, 'Attendance updated successfully', { attendance: alreadyMarked });
    }

    const attendance = await StaffAttendance.create({
      staffId: staff.id,
      date,
      status,
      checkIn,
      checkOut,
      notes,
      approvalStatus: 'pending',
    });

    sendSuccess(res, 200, 'Attendance marked successfully', { attendance });
  } catch (error) {
    next(error);
  }
};

export const getPerformance = async (req, res, next) => {
  try {
    const staff = await Staff.findByPk(req.params.id, {
      attributes: ['id', 'name', 'role', 'totalServicesCompleted', 'totalRevenue', 'averageRating', 'totalAppointments', 'commission'],
    });

    if (!staff) {return next(new AppError('Staff member not found', 404));}

    res.set('Cache-Control', 'public, max-age=60');

    sendSuccess(res, 200, 'Performance stats fetched successfully', {
      staff: staff.toJSON(),
    });
  } catch (error) {
    next(error);
  }
};
