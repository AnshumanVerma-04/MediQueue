import MedicalRecord from '../models/MedicalRecord.js';
import Patient from '../models/Patient.js';
import Doctor from '../models/Doctor.js';
import Appointment from '../models/Appointment.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { formatUploadedAttachments } from '../services/storageService.js';
import { recordAuditLog } from '../services/auditService.js';

// GET /api/medical-records
export const listMedicalRecords = asyncHandler(async (req, res) => {
  const { patientId } = req.query;
  let filter = {};

  if (req.user.role === 'patient') {
    const patient = await Patient.findOne({ user: req.user._id });
    if (!patient) return res.json({ success: true, count: 0, records: [] });
    filter = { patient: patient._id, isConfidential: false };
  } else if (req.user.role === 'doctor') {
    const doctor = await Doctor.findOne({ user: req.user._id });
    if (!doctor) throw new ApiError(403, 'Doctor profile not found.');

    if (patientId) {
      const assigned = await Appointment.exists({ doctor: doctor._id, patient: patientId });
      const createdByDoctor = await MedicalRecord.exists({ doctor: doctor._id, patient: patientId });
      if (!assigned && !createdByDoctor) {
        await recordAuditLog({
          req,
          action: 'MEDICAL_RECORD_ACCESS_DENIED',
          resourceType: 'MedicalRecord',
          resourceId: patientId,
          status: 'DENIED',
        });
        throw new ApiError(403, 'Not authorized to access medical records for this patient.');
      }
      filter = { patient: patientId };
    } else {
      filter = { doctor: doctor._id };
    }
  } else if (req.user.role === 'admin') {
    if (patientId) filter.patient = patientId;
  } else {
    throw new ApiError(403, 'Receptionist accounts cannot view clinical medical records.');
  }

  const records = await MedicalRecord.find(filter)
    .populate({ path: 'patient', select: 'mrn', populate: { path: 'user', select: 'name' } })
    .populate({ path: 'doctor', select: 'specialty', populate: { path: 'user', select: 'name' } })
    .sort({ createdAt: -1 });

  await recordAuditLog({
    req,
    action: 'MEDICAL_RECORD_LIST',
    resourceType: 'MedicalRecord',
    details: { count: records.length },
  });

  res.json({ success: true, count: records.length, records });
});

// POST /api/medical-records (Doctor only)
export const createMedicalRecord = asyncHandler(async (req, res) => {
  const doctor = await Doctor.findOne({ user: req.user._id });
  if (!doctor) throw new ApiError(404, 'Doctor profile not found.');

  const {
    patientId,
    appointmentId,
    recordType = 'Consultation Note',
    diagnosis,
    clinicalNotes,
    vitals,
    prescriptions,
    isConfidential = false,
  } = req.body;

  const patient = await Patient.findById(patientId);
  if (!patient) throw new ApiError(404, 'Patient not found.');

  const hasCareRelationship = await Appointment.exists({ doctor: doctor._id, patient: patient._id });
  if (!hasCareRelationship) {
    throw new ApiError(403, 'Cannot create record: patient is not assigned to your consultations.');
  }

  const parsedVitals = typeof vitals === 'string' ? JSON.parse(vitals) : vitals || {};
  const parsedPrescriptions = typeof prescriptions === 'string' ? JSON.parse(prescriptions) : prescriptions || [];
  const attachments = formatUploadedAttachments(req.files);

  const record = await MedicalRecord.create({
    patient: patient._id,
    doctor: doctor._id,
    appointment: appointmentId || undefined,
    recordType,
    diagnosis,
    clinicalNotes,
    vitals: parsedVitals,
    prescriptions: parsedPrescriptions,
    attachments,
    isConfidential: Boolean(isConfidential),
  });

  await recordAuditLog({
    req,
    action: 'MEDICAL_RECORD_CREATE',
    resourceType: 'MedicalRecord',
    resourceId: record._id,
    details: { patientId: patient._id, recordType },
  });

  res.status(201).json({ success: true, record });
});

// GET /api/medical-records/:id
export const getMedicalRecordById = asyncHandler(async (req, res) => {
  const record = await MedicalRecord.findById(req.params.id)
    .populate({ path: 'patient', populate: { path: 'user', select: 'name email' } })
    .populate({ path: 'doctor', populate: { path: 'user', select: 'name' } });

  if (!record) throw new ApiError(404, 'Medical record not found.');

  if (req.user.role === 'patient') {
    if (!record.patient.user._id.equals(req.user._id) || record.isConfidential) {
      await recordAuditLog({
        req,
        action: 'MEDICAL_RECORD_ACCESS_DENIED',
        resourceType: 'MedicalRecord',
        resourceId: record._id,
        status: 'DENIED',
      });
      throw new ApiError(403, 'Unauthorized access to medical record.');
    }
  } else if (req.user.role === 'doctor') {
    const doctor = await Doctor.findOne({ user: req.user._id });
    const assigned = doctor && (await Appointment.exists({ doctor: doctor._id, patient: record.patient._id }));
    if (!doctor || (!record.doctor._id.equals(doctor._id) && !assigned)) {
      await recordAuditLog({
        req,
        action: 'MEDICAL_RECORD_ACCESS_DENIED',
        resourceType: 'MedicalRecord',
        resourceId: record._id,
        status: 'DENIED',
      });
      throw new ApiError(403, 'Unauthorized access to medical record.');
    }
  } else if (req.user.role !== 'admin') {
    throw new ApiError(403, 'Unauthorized role for medical record access.');
  }

  await recordAuditLog({
    req,
    action: 'MEDICAL_RECORD_VIEW',
    resourceType: 'MedicalRecord',
    resourceId: record._id,
  });

  res.json({ success: true, record });
});
