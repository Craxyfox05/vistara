import { Op } from 'sequelize';
import StaffAttendance from '../models/StaffAttendance.model.js';
import Staff from '../models/Staff.model.js';
import AppError from '../utils/AppError.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { getPagination } from '../utils/paginate.js';

export const getAllAttendance = async (req, res, next) => {
  try {
    const { offset, limit, buildMeta } = getPagination(req.query);
    const where = {};

    if (req.query.staffId) { where.staffId = req.query.staffId; }
    if (req.query.date) { where.date = req.query.date; }
    if (req.query.status) { where.status = req.query.status; }
    if (req.query.approvalStatus) { where.approvalStatus = req.query.approvalStatus; }
    if (req.query.startDate) {
      where.date = { ...where.date, [Op.gte]: req.query.startDate };
    }
    if (req.query.endDate) {
      where.date = { ...where.date, [Op.lte]: req.query.endDate };
    }

    const { count, rows } = await StaffAttendance.findAndCountAll({
      where,
      include: [
        {
          association: 'staff',
          attributes: ['id', 'name', 'role'],
          // Removed/deactivated employees must not surface in attendance views.
          where: { isActive: true },
        },
      ],
      offset,
      limit,
      order: [['date', 'DESC'], ['createdAt', 'DESC']],
    });

    sendSuccess(res, 200, 'Attendance records fetched successfully', { attendance: rows }, buildMeta(count));
  } catch (error) {
    next(error);
  }
};

export const getMyAttendance = async (req, res, next) => {
  try {
    const user = req.user;
    const staff = await Staff.findOne({ where: { userId: user.id } });
    if (!staff) {
      return next(new AppError('Staff profile not found for this user', 404));
    }

    const { offset, limit, buildMeta } = getPagination(req.query);
    const where = { staffId: staff.id };

    if (req.query.date) { where.date = req.query.date; }
    if (req.query.status) { where.status = req.query.status; }
    if (req.query.approvalStatus) { where.approvalStatus = req.query.approvalStatus; }
    if (req.query.startDate) {
      where.date = { ...where.date, [Op.gte]: req.query.startDate };
    }
    if (req.query.endDate) {
      where.date = { ...where.date, [Op.lte]: req.query.endDate };
    }

    const { count, rows } = await StaffAttendance.findAndCountAll({
      where,
      offset,
      limit,
      order: [['date', 'DESC'], ['createdAt', 'DESC']],
    });

    sendSuccess(res, 200, 'My attendance records fetched successfully', rows, buildMeta(count));
  } catch (error) {
    next(error);
  }
};

export const updateAttendance = async (req, res, next) => {
  try {
    const record = await StaffAttendance.findByPk(req.params.id);
    if (!record) {
      return next(new AppError('Attendance record not found', 404));
    }

    const allowedFields = ['status', 'checkIn', 'checkOut', 'notes', 'approvalStatus'];
    const updates = {};
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    if (Object.keys(updates).length === 0) {
      return next(new AppError('No valid fields provided for update', 400));
    }

    await record.update(updates);
    sendSuccess(res, 200, 'Attendance record updated successfully', { attendance: record });
  } catch (error) {
    next(error);
  }
};
