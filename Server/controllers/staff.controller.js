import { Op } from 'sequelize';
import Staff from '../models/Staff.model.js';
import StaffAttendance from '../models/StaffAttendance.model.js';
import AppError from '../utils/AppError.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { getPagination, parseFieldSelect } from '../utils/paginate.js';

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
    sendSuccess(res, 200, 'Staff member updated successfully', { staff });
  } catch (error) {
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
      return next(new AppError('Attendance already marked for this date. Use update instead.', 409));
    }

    const attendance = await StaffAttendance.create({
      staffId: staff.id,
      date,
      status,
      checkIn,
      checkOut,
      notes,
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
