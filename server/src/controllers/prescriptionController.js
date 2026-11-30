import { generatePrescriptionPdfBuffer } from '../services/pdfService.js';
import * as prescriptionService from '../services/prescriptionService.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';

export const createPrescription = asyncHandler(async (req, res) => {
  const prescription = await prescriptionService.createPrescription(req.user._id, req.body);
  return sendSuccess(res, 201, 'Prescription created successfully', { prescription });
});

export const getMyPrescriptions = asyncHandler(async (req, res) => {
  const result = await prescriptionService.getMyPrescriptions(req.user._id, req.query);
  return sendSuccess(res, 200, 'Prescriptions fetched successfully', result);
});

export const getPrescriptionById = asyncHandler(async (req, res) => {
  const prescription = await prescriptionService.getAuthorizedPrescription(req.params.id, req.user);
  return sendSuccess(res, 200, 'Prescription fetched successfully', { prescription });
});

export const downloadPrescriptionPdf = asyncHandler(async (req, res) => {
  const prescription = await prescriptionService.getAuthorizedPrescription(req.params.id, req.user);
  const pdfBuffer = await generatePrescriptionPdfBuffer(prescription);

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="clinicq-prescription-${prescription._id}.pdf"`
  );
  res.setHeader('Content-Length', pdfBuffer.length);
  return res.status(200).send(pdfBuffer);
});
