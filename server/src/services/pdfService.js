import PDFDocument from 'pdfkit';
import env from '../config/env.js';
import { formatDateOnlyUTC } from '../utils/dateUtils.js';

/**
 * Generates a clinic-branded prescription PDF as a Buffer.
 */
export function generatePrescriptionPdfBuffer(prescription) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 48 });
    const chunks = [];

    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const doctorName = prescription.doctor?.user?.name || 'Doctor';
    const specialization = prescription.doctor?.specialization || '';
    const departmentName = prescription.doctor?.department?.name || '';
    const patientName = prescription.patient?.name || 'Patient';
    const patientPhone = prescription.patient?.phone || '-';
    const patientEmail = prescription.patient?.email || '-';
    const apptDate = prescription.appointment?.date
      ? formatDateOnlyUTC(prescription.appointment.date)
      : formatDateOnlyUTC(prescription.createdAt);
    const slotTime = prescription.appointment?.slotStart
      ? `${prescription.appointment.slotStart} - ${prescription.appointment.slotEnd}`
      : '-';

    // Clinic Header Banner
    doc.rect(0, 0, doc.page.width, 96).fill('#0f766e');
    doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(22).text(env.clinicName, 48, 26);
    doc
      .font('Helvetica')
      .fontSize(10)
      .text(`${env.clinicAddress}  |  Tel: ${env.clinicPhone}`, 48, 55);
    doc.fontSize(10).text(`Digital Prescription  •  Ref #${prescription._id.toString().slice(-8).toUpperCase()}`, 48, 71);

    doc.fillColor('#0f172a');

    // Doctor & Patient Details Box
    let y = 118;
    doc.roundedRect(48, y, 499, 86, 6).lineWidth(1).strokeColor('#cbd5e1').stroke();

    doc.font('Helvetica-Bold').fontSize(11).fillColor('#0f766e').text('CONSULTING PHYSICIAN', 62, y + 12);
    doc.font('Helvetica-Bold').fontSize(12).fillColor('#0f172a').text(`Dr. ${doctorName}`, 62, y + 29);
    doc
      .font('Helvetica')
      .fontSize(10)
      .fillColor('#475569')
      .text(`${specialization}${departmentName ? ` (${departmentName})` : ''}`, 62, y + 46);
    doc.text(`Visit Date: ${apptDate} (${slotTime})`, 62, y + 62);

    doc.font('Helvetica-Bold').fontSize(11).fillColor('#0f766e').text('PATIENT DETAILS', 310, y + 12);
    doc.font('Helvetica-Bold').fontSize(12).fillColor('#0f172a').text(patientName, 310, y + 29);
    doc.font('Helvetica').fontSize(10).fillColor('#475569').text(`Phone: ${patientPhone}`, 310, y + 46);
    doc.text(`Email: ${patientEmail}`, 310, y + 62);

    y += 108;

    // Diagnosis
    doc.font('Helvetica-Bold').fontSize(12).fillColor('#0f766e').text('Diagnosis', 48, y);
    y += 18;
    doc
      .font('Helvetica')
      .fontSize(11)
      .fillColor('#0f172a')
      .text(prescription.diagnosis, 48, y, { width: 499 });
    y = doc.y + 18;

    // Rx Header
    doc.font('Helvetica-Bold').fontSize(13).fillColor('#0f766e').text('Rx — Prescribed Medicines', 48, y);
    y += 20;

    // Table Header
    doc.rect(48, y, 499, 24).fill('#f1f5f9');
    doc.fillColor('#334155').font('Helvetica-Bold').fontSize(9.5);
    doc.text('Medicine', 56, y + 7, { width: 140 });
    doc.text('Dosage', 200, y + 7, { width: 75 });
    doc.text('Frequency', 280, y + 7, { width: 95 });
    doc.text('Duration', 380, y + 7, { width: 65 });
    doc.text('Notes', 450, y + 7, { width: 90 });
    y += 28;

    // Medicines Rows
    doc.font('Helvetica').fontSize(9.5).fillColor('#0f172a');
    for (const med of prescription.medicines || []) {
      if (y > 690) {
        doc.addPage();
        y = 48;
      }
      const startY = y;
      doc.font('Helvetica-Bold').text(med.name, 56, startY, { width: 140 });
      const maxH = Math.max(doc.y - startY, 16);
      doc.font('Helvetica').text(med.dosage, 200, startY, { width: 75 });
      doc.text(med.frequency, 280, startY, { width: 95 });
      doc.text(med.duration, 380, startY, { width: 65 });
      doc.text(med.notes || '-', 450, startY, { width: 90 });

      y = Math.max(doc.y, startY + maxH) + 8;
      doc.moveTo(48, y).lineTo(547, y).lineWidth(0.5).strokeColor('#e2e8f0').stroke();
      y += 8;
    }

    y += 10;

    // Advice & Follow-up
    if (prescription.advice) {
      doc.font('Helvetica-Bold').fontSize(11).fillColor('#0f766e').text('Clinical Advice & Instructions', 48, y);
      y += 16;
      doc.font('Helvetica').fontSize(10.5).fillColor('#0f172a').text(prescription.advice, 48, y, { width: 499 });
      y = doc.y + 16;
    }

    if (prescription.followUpDate) {
      doc
        .font('Helvetica-Bold')
        .fontSize(10.5)
        .fillColor('#0f172a')
        .text(`Follow-up Visit Recommended: ${formatDateOnlyUTC(prescription.followUpDate)}`, 48, y);
      y = doc.y + 20;
    }

    // Footer Signature
    const footerY = Math.max(y + 24, 710);
    doc.moveTo(370, footerY).lineTo(547, footerY).lineWidth(1).strokeColor('#94a3b8').stroke();
    doc
      .font('Helvetica-Bold')
      .fontSize(10)
      .fillColor('#0f172a')
      .text(`Dr. ${doctorName}`, 370, footerY + 6, { width: 177, align: 'right' });
    doc
      .font('Helvetica')
      .fontSize(8.5)
      .fillColor('#64748b')
      .text('Digitally issued via ClinicQ', 48, footerY + 6);

    doc.end();
  });
}
