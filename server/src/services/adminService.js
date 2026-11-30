import Department from '../models/Department.js';
import DoctorProfile from '../models/DoctorProfile.js';
import User from '../models/User.js';
import Appointment from '../models/Appointment.js';
import Payment from '../models/Payment.js';
import ApiError from '../utils/ApiError.js';
import { parseDateOnlyUTC } from '../utils/dateUtils.js';

export async function createDepartment({ name, description }) {
  const existing = await Department.findOne({ name: new RegExp(`^${escapeRegex(name)}$`, 'i') });
  if (existing) {
    throw new ApiError(409, 'A department with this name already exists.');
  }
  return Department.create({ name, description });
}

export async function updateDepartment(id, updates) {
  const department = await Department.findById(id);
  if (!department) {
    throw new ApiError(404, 'Department not found.');
  }

  if (updates.name !== undefined) {
    const dup = await Department.findOne({
      _id: { $ne: id },
      name: new RegExp(`^${escapeRegex(updates.name)}$`, 'i'),
    });
    if (dup) {
      throw new ApiError(409, 'Another department with this name already exists.');
    }
    department.name = updates.name;
  }

  if (updates.description !== undefined) {
    department.description = updates.description;
  }

  await department.save();
  return department;
}

export async function deleteDepartment(id) {
  const department = await Department.findById(id);
  if (!department) {
    throw new ApiError(404, 'Department not found.');
  }

  const assignedDoctorsCount = await DoctorProfile.countDocuments({ department: id });
  if (assignedDoctorsCount > 0) {
    throw new ApiError(
      409,
      `Cannot delete department while ${assignedDoctorsCount} doctor(s) are assigned to it.`
    );
  }

  await department.deleteOne();
  return department;
}

export async function createDoctor(data) {
  const department = await Department.findById(data.department);
  if (!department) {
    throw new ApiError(404, 'Department not found.');
  }

  const existingUser = await User.findOne({ email: data.email.toLowerCase() });
  if (existingUser) {
    throw new ApiError(409, 'An account with this email already exists.');
  }

  const passwordHash = await User.hashPassword(data.password);
  const user = await User.create({
    name: data.name,
    email: data.email.toLowerCase(),
    passwordHash,
    phone: data.phone,
    role: 'doctor',
    isActive: true,
  });

  try {
    const profile = await DoctorProfile.create({
      user: user._id,
      department: department._id,
      specialization: data.specialization,
      experienceYears: data.experienceYears,
      consultationFee: data.consultationFee,
      bio: data.bio || '',
      photoUrl: data.photoUrl || '',
      slotDurationMins: data.slotDurationMins || 15,
      weeklyAvailability: data.weeklyAvailability || [],
    });

    const populated = await DoctorProfile.findById(profile._id)
      .populate('user', '-passwordHash')
      .populate('department', 'name description');

    return populated;
  } catch (err) {
    // Rollback user creation if doctor profile fails
    await User.findByIdAndDelete(user._id);
    throw err;
  }
}

export async function createReceptionist({ name, email, password, phone }) {
  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists.');
  }

  const passwordHash = await User.hashPassword(password);
  const user = await User.create({
    name,
    email: email.toLowerCase(),
    passwordHash,
    phone,
    role: 'receptionist',
    isActive: true,
  });

  return user.toJSON();
}

export async function listUsers({ role, isActive, search, page = 1, limit = 20 }) {
  const filter = {};
  if (role) filter.role = role;
  if (isActive !== undefined && isActive !== '') {
    filter.isActive = isActive === 'true' || isActive === true;
  }
  if (search) {
    const regex = new RegExp(escapeRegex(search.trim()), 'i');
    filter.$or = [{ name: regex }, { email: regex }, { phone: regex }];
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 20));
  const skip = (pageNum - 1) * limitNum;

  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limitNum),
    User.countDocuments(filter),
  ]);

  return {
    users,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum) || 1,
    },
  };
}

export async function updateUserStatus(adminUserId, targetUserId, isActive) {
  if (adminUserId.toString() === targetUserId.toString() && !isActive) {
    throw new ApiError(400, 'You cannot deactivate your own admin account.');
  }

  const user = await User.findById(targetUserId);
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  user.isActive = isActive;
  await user.save();
  return user.toJSON();
}

export async function listAllAppointments({ date, doctorId, status, type, page = 1, limit = 20 }) {
  const filter = {};
  if (date) filter.date = parseDateOnlyUTC(date);
  if (doctorId) filter.doctor = doctorId;
  if (status) filter.status = status;
  if (type) filter.type = type;

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 20));
  const skip = (pageNum - 1) * limitNum;

  const [appointments, total] = await Promise.all([
    Appointment.find(filter)
      .populate('patient', 'name email phone')
      .populate({
        path: 'doctor',
        populate: [
          { path: 'user', select: 'name email phone' },
          { path: 'department', select: 'name' },
        ],
      })
      .populate('payment')
      .sort({ date: -1, slotStart: 1 })
      .skip(skip)
      .limit(limitNum),
    Appointment.countDocuments(filter),
  ]);

  return {
    appointments,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum) || 1,
    },
  };
}

export async function getAnalytics() {
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setUTCDate(thirtyDaysAgo.getUTCDate() - 29);
  thirtyDaysAgo.setUTCHours(0, 0, 0, 0);

  const [
    totalUsersByRole,
    totalAppointments,
    appointmentsByDay,
    revenueSummary,
    revenueByMonth,
    topDoctors,
    statusBreakdown,
  ] = await Promise.all([
    User.aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }]),
    Appointment.countDocuments(),
    Appointment.aggregate([
      { $match: { date: { $gte: thirtyDaysAgo } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$date' } },
          count: { $sum: 1 },
          completed: { $sum: { $cond: [{ $eq: ['$status', 'COMPLETED'] }, 1, 0] } },
          cancelled: { $sum: { $cond: [{ $eq: ['$status', 'CANCELLED'] }, 1, 0] } },
        },
      },
      { $sort: { _id: 1 } },
      { $project: { _id: 0, date: '$_id', count: 1, completed: 1, cancelled: 1 } },
    ]),
    Payment.aggregate([
      { $match: { status: 'PAID' } },
      { $group: { _id: null, totalRevenue: { $sum: '$amount' }, paidCount: { $sum: 1 } } },
    ]),
    Payment.aggregate([
      { $match: { status: 'PAID' } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m', date: { $ifNull: ['$paidAt', '$createdAt'] } } },
          revenue: { $sum: '$amount' },
          transactions: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
      { $project: { _id: 0, month: '$_id', revenue: 1, transactions: 1 } },
    ]),
    Appointment.aggregate([
      { $match: { status: { $ne: 'CANCELLED' } } },
      { $group: { _id: '$doctor', appointments: { $sum: 1 } } },
      { $sort: { appointments: -1 } },
      { $limit: 5 },
      {
        $lookup: {
          from: 'doctorprofiles',
          localField: '_id',
          foreignField: '_id',
          as: 'profile',
        },
      },
      { $unwind: '$profile' },
      {
        $lookup: {
          from: 'users',
          localField: 'profile.user',
          foreignField: '_id',
          as: 'user',
        },
      },
      { $unwind: '$user' },
      {
        $lookup: {
          from: 'departments',
          localField: 'profile.department',
          foreignField: '_id',
          as: 'department',
        },
      },
      { $unwind: { path: '$department', preserveNullAndEmptyArrays: true } },
      {
        $project: {
          _id: 0,
          doctorId: '$_id',
          name: '$user.name',
          specialization: '$profile.specialization',
          department: '$department.name',
          appointments: 1,
          consultationFee: '$profile.consultationFee',
        },
      },
    ]),
    Appointment.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
      { $project: { _id: 0, status: '$_id', count: 1 } },
    ]),
  ]);

  const roleCounts = totalUsersByRole.reduce((acc, item) => {
    acc[item._id] = item.count;
    return acc;
  }, {});

  return {
    summary: {
      totalAppointments,
      totalRevenue: revenueSummary[0]?.totalRevenue || 0,
      paidTransactions: revenueSummary[0]?.paidCount || 0,
      totalDoctors: roleCounts.doctor || 0,
      totalPatients: roleCounts.patient || 0,
      totalReceptionists: roleCounts.receptionist || 0,
    },
    appointmentsByDay,
    revenueByMonth,
    topDoctors,
    statusBreakdown,
  };
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
