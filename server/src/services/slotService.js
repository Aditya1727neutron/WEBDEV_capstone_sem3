import Appointment from '../models/Appointment.js';
import DoctorProfile from '../models/DoctorProfile.js';
import ApiError from '../utils/ApiError.js';
import {
  formatDateOnlyUTC,
  getClinicNow,
  getSlotTimestampMs,
  getWeekdayName,
  minutesToTime,
  parseDateOnlyUTC,
  timeToMinutes,
} from '../utils/dateUtils.js';

/**
 * Splits a [startTime, endTime) block into discrete slots of durationMins.
 */
export function buildTimeSlots(startTime, endTime, durationMins) {
  const startMins = timeToMinutes(startTime);
  const endMins = timeToMinutes(endTime);
  const slots = [];

  for (let cursor = startMins; cursor + durationMins <= endMins; cursor += durationMins) {
    slots.push({
      slotStart: minutesToTime(cursor),
      slotEnd: minutesToTime(cursor + durationMins),
    });
  }
  return slots;
}

/**
 * Generates bookable slots for a doctor on a given YYYY-MM-DD date,
 * excluding leave dates, already booked slots, and past slots.
 */
export async function getAvailableSlots(doctorProfileId, dateStr, nowMs = Date.now()) {
  const targetDateUTC = parseDateOnlyUTC(dateStr);

  const doctor = await DoctorProfile.findById(doctorProfileId)
    .populate('user', 'name isActive')
    .populate('department', 'name');

  if (!doctor || !doctor.user || !doctor.user.isActive) {
    throw new ApiError(404, 'Doctor not found or inactive.');
  }

  const weekday = getWeekdayName(dateStr);
  const clinicNow = getClinicNow(undefined, nowMs);

  // Past dates never return slots
  if (dateStr < clinicNow.dateStr) {
    return {
      doctorId: doctor._id,
      date: dateStr,
      weekday,
      slotDurationMins: doctor.slotDurationMins,
      isOnLeave: false,
      slots: [],
    };
  }

  // Check if date is in doctor's leaveDates
  const isOnLeave = doctor.leaveDates.some((d) => formatDateOnlyUTC(d) === dateStr);
  if (isOnLeave) {
    return {
      doctorId: doctor._id,
      date: dateStr,
      weekday,
      slotDurationMins: doctor.slotDurationMins,
      isOnLeave: true,
      slots: [],
    };
  }

  const dayWindows = doctor.weeklyAvailability.filter((block) => block.day === weekday);
  if (dayWindows.length === 0) {
    return {
      doctorId: doctor._id,
      date: dateStr,
      weekday,
      slotDurationMins: doctor.slotDurationMins,
      isOnLeave: false,
      slots: [],
    };
  }

  // Generate candidate slots and deduplicate by slotStart
  const slotMap = new Map();
  for (const window of dayWindows) {
    const generated = buildTimeSlots(window.startTime, window.endTime, doctor.slotDurationMins);
    for (const slot of generated) {
      if (!slotMap.has(slot.slotStart)) {
        slotMap.set(slot.slotStart, slot);
      }
    }
  }

  // Query active (non-CANCELLED) appointments for this doctor and date
  const bookedAppointments = await Appointment.find({
    doctor: doctor._id,
    date: targetDateUTC,
    status: { $ne: 'CANCELLED' },
  }).select('slotStart');

  const bookedStartSet = new Set(bookedAppointments.map((appt) => appt.slotStart));

  const availableSlots = Array.from(slotMap.values())
    .sort((a, b) => a.slotStart.localeCompare(b.slotStart))
    .filter((slot) => {
      if (bookedStartSet.has(slot.slotStart)) return false;
      const slotTimestampMs = getSlotTimestampMs(dateStr, slot.slotStart);
      return slotTimestampMs > nowMs;
    });

  return {
    doctorId: doctor._id,
    date: dateStr,
    weekday,
    slotDurationMins: doctor.slotDurationMins,
    isOnLeave: false,
    slots: availableSlots,
  };
}

/**
 * Validates that a requested (dateStr, slotStart) belongs to the doctor's schedule,
 * is not on a leave date, and is not in the past. Returns { dateUTC, slotEnd }.
 */
export async function validateDoctorSlotWindow(doctorProfileId, dateStr, slotStart, nowMs = Date.now()) {
  const dateUTC = parseDateOnlyUTC(dateStr);
  const doctor = await DoctorProfile.findById(doctorProfileId).populate('user', 'name isActive');

  if (!doctor || !doctor.user || !doctor.user.isActive) {
    throw new ApiError(404, 'Doctor not found or inactive.');
  }

  const isOnLeave = doctor.leaveDates.some((d) => formatDateOnlyUTC(d) === dateStr);
  if (isOnLeave) {
    throw new ApiError(400, 'Doctor is on leave on the selected date.');
  }

  const weekday = getWeekdayName(dateStr);
  const dayWindows = doctor.weeklyAvailability.filter((block) => block.day === weekday);
  let matchedSlot = null;

  for (const window of dayWindows) {
    const generated = buildTimeSlots(window.startTime, window.endTime, doctor.slotDurationMins);
    matchedSlot = generated.find((s) => s.slotStart === slotStart);
    if (matchedSlot) break;
  }

  if (!matchedSlot) {
    throw new ApiError(400, `Slot ${slotStart} is outside the doctor's schedule for ${weekday}.`);
  }

  if (getSlotTimestampMs(dateStr, slotStart) <= nowMs) {
    throw new ApiError(400, 'Cannot book or reschedule into a past time slot.');
  }

  return { doctor, dateUTC, slotEnd: matchedSlot.slotEnd };
}
