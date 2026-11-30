import crypto from 'crypto';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import cloudinary, { isCloudinaryConfigured } from '../config/cloudinary.js';
import env from '../config/env.js';
import Appointment from '../models/Appointment.js';
import Report from '../models/Report.js';
import ApiError from '../utils/ApiError.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const UPLOADS_DIR = path.resolve(__dirname, '../../uploads');

function uploadBufferToCloudinary(buffer, originalname) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: 'clinicq/reports',
        resource_type: 'auto',
        public_id: `${Date.now()}_${path.parse(originalname).name.replace(/[^a-zA-Z0-9_-]/g, '_')}`,
      },
      (error, result) => {
        if (error) return reject(error);
        return resolve(result);
      }
    );
    stream.end(buffer);
  });
}

async function saveBufferLocally(file) {
  await fs.mkdir(UPLOADS_DIR, { recursive: true });
  const ext = path.extname(file.originalname || '').toLowerCase() || '.bin';
  const safeBase = path
    .parse(file.originalname || 'report')
    .name.replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 40);
  const filename = `${Date.now()}_${crypto.randomBytes(3).toString('hex')}_${safeBase}${ext}`;
  const fullPath = path.join(UPLOADS_DIR, filename);
  await fs.writeFile(fullPath, file.buffer);
  return {
    fileUrl: `${env.serverUrl}/uploads/${filename}`,
    publicId: `local:${filename}`,
  };
}

export async function uploadMedicalReport(patientUserId, { title, appointmentId, file }) {
  if (!file) {
    throw new ApiError(400, 'Please select a report file (PDF or image) to upload.');
  }

  let linkedAppointment = null;
  if (appointmentId) {
    const appt = await Appointment.findOne({ _id: appointmentId, patient: patientUserId });
    if (!appt) {
      throw new ApiError(404, 'Referenced appointment not found for this patient.');
    }
    linkedAppointment = appt._id;
  }

  let fileUrl;
  let publicId;

  if (isCloudinaryConfigured()) {
    const uploaded = await uploadBufferToCloudinary(file.buffer, file.originalname);
    fileUrl = uploaded.secure_url;
    publicId = uploaded.public_id;
  } else {
    const localSaved = await saveBufferLocally(file);
    fileUrl = localSaved.fileUrl;
    publicId = localSaved.publicId;
  }

  const report = await Report.create({
    patient: patientUserId,
    appointment: linkedAppointment,
    title,
    fileUrl,
    publicId,
    mimeType: file.mimetype,
  });

  return report;
}

export async function getMyReports(patientUserId, { page = 1, limit = 20 }) {
  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 20));
  const skip = (pageNum - 1) * limitNum;

  const [reports, total] = await Promise.all([
    Report.find({ patient: patientUserId })
      .populate('appointment', 'date slotStart status')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum),
    Report.countDocuments({ patient: patientUserId }),
  ]);

  return {
    reports,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum) || 1,
    },
  };
}
