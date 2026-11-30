import Appointment from '../models/Appointment.js';
import DoctorProfile from '../models/DoctorProfile.js';
import { emitToQueueRoom } from '../sockets/queueSocket.js';
import ApiError from '../utils/ApiError.js';
import { formatDateOnlyUTC, getClinicNow, parseDateOnlyUTC } from '../utils/dateUtils.js';

export async function getNextTokenNumber(doctorProfileId, dateUTC) {
  const lastWithToken = await Appointment.findOne({
    doctor: doctorProfileId,
    date: dateUTC,
    tokenNumber: { $ne: null },
  })
    .sort({ tokenNumber: -1 })
    .select('tokenNumber');

  return (lastWithToken?.tokenNumber || 0) + 1;
}

export async function getDoctorQueueSnapshot(doctorProfileId, dateStr = getClinicNow().dateStr) {
  const dateUTC = parseDateOnlyUTC(dateStr);

  const doctor = await DoctorProfile.findById(doctorProfileId)
    .populate('user', 'name email phone')
    .populate('department', 'name');

  if (!doctor) {
    throw new ApiError(404, 'Doctor not found.');
  }

  const appointments = await Appointment.find({
    doctor: doctor._id,
    date: dateUTC,
    status: { $in: ['BOOKED', 'CHECKED_IN', 'IN_PROGRESS', 'COMPLETED'] },
  })
    .populate('patient', 'name phone email')
    .populate('payment')
    .sort({ tokenNumber: 1, slotStart: 1 });

  const currentServing = appointments.find((a) => a.status === 'IN_PROGRESS') || null;
  const checkedInList = appointments
    .filter((a) => a.status === 'CHECKED_IN')
    .sort((a, b) => (a.tokenNumber || 9999) - (b.tokenNumber || 9999));
  const bookedList = appointments.filter((a) => a.status === 'BOOKED');
  const completedList = appointments.filter((a) => a.status === 'COMPLETED');

  const slotDurationMins = doctor.slotDurationMins || 15;
  const waitingQueue = checkedInList.map((appt, idx) => {
    const patientsAhead = idx + (currentServing ? 1 : 0);
    return {
      ...appt.toJSON(),
      positionInQueue: idx + 1,
      patientsAhead,
      estimatedWaitMins: patientsAhead * slotDurationMins,
    };
  });

  return {
    doctorId: doctor._id.toString(),
    doctorName: doctor.user?.name || 'Doctor',
    departmentName: doctor.department?.name || '',
    date: dateStr,
    slotDurationMins,
    currentServing: currentServing ? currentServing.toJSON() : null,
    waitingQueue,
    upcomingBooked: bookedList.map((a) => a.toJSON()),
    stats: {
      waitingCount: waitingQueue.length,
      bookedCount: bookedList.length,
      completedCount: completedList.length,
      inProgressCount: currentServing ? 1 : 0,
    },
  };
}

export async function emitDoctorQueueUpdate(doctorProfileId, date) {
  const dateStr = typeof date === 'string' ? date : formatDateOnlyUTC(date);
  const snapshot = await getDoctorQueueSnapshot(doctorProfileId, dateStr);
  emitToQueueRoom(doctorProfileId.toString(), dateStr, 'queueUpdated', snapshot);
  return snapshot;
}

export async function callNextPatient(doctorUserId, { completeCurrent = false } = {}) {
  const doctor = await DoctorProfile.findOne({ user: doctorUserId });
  if (!doctor) {
    throw new ApiError(404, 'Doctor profile not found.');
  }

  const todayStr = getClinicNow().dateStr;
  const dateUTC = parseDateOnlyUTC(todayStr);

  let completedAppointment = null;
  const currentInProgress = await Appointment.findOne({
    doctor: doctor._id,
    date: dateUTC,
    status: 'IN_PROGRESS',
  });

  if (currentInProgress) {
    if (!completeCurrent) {
      throw new ApiError(
        400,
        'A consultation is currently in progress. Please mark it completed before calling the next patient.'
      );
    }
    currentInProgress.status = 'COMPLETED';
    currentInProgress.completedAt = new Date();
    await currentInProgress.save();
    completedAppointment = currentInProgress;
  }

  const nextCheckedIn = await Appointment.findOne({
    doctor: doctor._id,
    date: dateUTC,
    status: 'CHECKED_IN',
  })
    .sort({ tokenNumber: 1, checkedInAt: 1, slotStart: 1 })
    .populate('patient', 'name email phone')
    .populate('payment');

  if (!nextCheckedIn) {
    if (completedAppointment) {
      const snapshot = await emitDoctorQueueUpdate(doctor._id, todayStr);
      return {
        currentAppointment: null,
        completedAppointment,
        snapshot,
      };
    }
    throw new ApiError(404, 'No checked-in patients waiting in today\'s queue.');
  }

  nextCheckedIn.status = 'IN_PROGRESS';
  await nextCheckedIn.save();

  const snapshot = await emitDoctorQueueUpdate(doctor._id, todayStr);
  return {
    currentAppointment: nextCheckedIn,
    completedAppointment,
    snapshot,
  };
}

export async function getPatientQueuePosition(patientUserId) {
  const todayStr = getClinicNow().dateStr;
  const dateUTC = parseDateOnlyUTC(todayStr);

  const activeAppointments = await Appointment.find({
    patient: patientUserId,
    date: dateUTC,
    status: { $in: ['BOOKED', 'CHECKED_IN', 'IN_PROGRESS'] },
  })
    .populate({
      path: 'doctor',
      populate: [
        { path: 'user', select: 'name' },
        { path: 'department', select: 'name' },
      ],
    })
    .populate('payment')
    .sort({ slotStart: 1 });

  const positions = [];
  for (const appt of activeAppointments) {
    const snapshot = await getDoctorQueueSnapshot(appt.doctor._id, todayStr);
    const waitingEntry = snapshot.waitingQueue.find(
      (item) => item._id.toString() === appt._id.toString()
    );

    const isYourTurn =
      snapshot.currentServing && snapshot.currentServing._id.toString() === appt._id.toString();

    positions.push({
      appointment: appt.toJSON(),
      doctorId: appt.doctor._id.toString(),
      doctorName: appt.doctor.user?.name || 'Doctor',
      departmentName: appt.doctor.department?.name || '',
      date: todayStr,
      currentServingToken: snapshot.currentServing?.tokenNumber || null,
      yourToken: appt.tokenNumber || null,
      status: appt.status,
      isYourTurn: Boolean(isYourTurn),
      positionInQueue: waitingEntry ? waitingEntry.positionInQueue : isYourTurn ? 0 : null,
      patientsAhead: waitingEntry ? waitingEntry.patientsAhead : isYourTurn ? 0 : null,
      estimatedWaitMins: waitingEntry ? waitingEntry.estimatedWaitMins : isYourTurn ? 0 : null,
      totalWaiting: snapshot.stats.waitingCount,
    });
  }

  return positions;
}
