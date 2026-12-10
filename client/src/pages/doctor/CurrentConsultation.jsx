import { useState } from 'react';
import { CheckCircle2, FileText, Play, Stethoscope, User } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { useHospital } from '../../context/HospitalContext';
import { hospitalApi } from '../../services/hospitalService';
import Badge from '../../components/ui/Badge';
import { EmptyState, LoadingSkeleton } from '../../components/ui/States';

export default function CurrentConsultation() {
  const { user } = useAuth();
  const { doctors, patients, appointments, loading, startConsultation, completeConsultation } = useHospital();
  const [diagnosis, setDiagnosis] = useState('');
  const [notes, setNotes] = useState('');
  const [savingRecord, setSavingRecord] = useState(false);

  const doctor =
    doctors.find((d) => d.userId === user?.id || d.id === user?.doctorProfile?._id) || doctors[0];

  if (loading && !doctor) return <LoadingSkeleton rows={3} />;
  if (!doctor) return <EmptyState icon={Stethoscope} title="Doctor profile unavailable" />;

  const current = appointments.find((a) => a.doctorId === doctor.id && a.status === 'In Consultation');
  const nextInLine = appointments.find((a) => a.doctorId === doctor.id && a.status === 'Checked-In');

  const patientRecord = current ? patients.find((p) => p.id === current.patientId) : null;

  const handleSaveClinicalRecord = async () => {
    if (!current) return;
    if (!diagnosis.trim() || !notes.trim()) {
      toast.error('Enter both diagnosis summary and clinical encounter notes.');
      return;
    }
    setSavingRecord(true);
    try {
      await hospitalApi.createMedicalRecord({
        patientId: current.patientId,
        appointmentId: current.id,
        diagnosis: diagnosis.trim(),
        clinicalNotes: notes.trim(),
      });
      toast.success('Clinical record saved securely to patient chart.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to save clinical record.');
    } finally {
      setSavingRecord(false);
    }
  };

  const handleComplete = async () => {
    if (!current) return;
    if (diagnosis.trim() && notes.trim()) {
      await handleSaveClinicalRecord();
    }
    await completeConsultation(current.id, doctor.id);
    setDiagnosis('');
    setNotes('');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-navy-900">Active Consultation Room</h1>
        <p className="text-sm text-slate-500">
          {doctor.room} · {doctor.department}
        </p>
      </div>

      {!current ? (
        <EmptyState
          icon={Stethoscope}
          title="No active consultation in progress"
          description={
            nextInLine
              ? `Next patient ready: ${nextInLine.patientName} (${nextInLine.tokenNumber}).`
              : 'No checked-in patients are currently waiting.'
          }
          action={
            nextInLine && (
              <button
                type="button"
                onClick={() => startConsultation(nextInLine.id, doctor.id)}
                className="mq-btn-primary"
              >
                <Play className="h-4 w-4" /> Start Consultation with {nextInLine.tokenNumber}
              </button>
            )
          }
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5 mq-card p-6 space-y-5">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-navy-700 text-white">
                  <User className="h-6 w-6" />
                </div>
                <div>
                  <span className="font-mono text-xs font-bold text-teal-600">{current.tokenNumber}</span>
                  <h2 className="text-lg font-bold text-navy-900">{current.patientName}</h2>
                  <p className="text-xs text-slate-500">MRN: {current.patientMrn}</p>
                </div>
              </div>
              <Badge status="In Consultation" dot />
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl bg-slate-50 p-3 border border-slate-100">
                <span className="text-slate-400">Age / Gender</span>
                <p className="mt-1 font-bold text-navy-900">
                  {patientRecord ? `${patientRecord.age} yrs · ${patientRecord.gender}` : 'Adult Outpatient'}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 border border-slate-100">
                <span className="text-slate-400">Blood Group</span>
                <p className="mt-1 font-bold text-navy-900">{patientRecord?.bloodGroup || 'Unknown'}</p>
              </div>
              <div className="col-span-2 rounded-xl bg-rose-50/70 p-3 border border-rose-100">
                <span className="text-rose-600 font-semibold">Allergies Alert</span>
                <p className="mt-0.5 font-bold text-rose-900">{patientRecord?.allergies || 'None reported'}</p>
              </div>
            </div>

            <div>
              <p className="mq-label">Visit Reason</p>
              <p className="rounded-xl bg-ice-50 p-3.5 text-sm text-navy-900 border border-ice-100">
                {current.reason}
              </p>
            </div>
          </div>

          <div className="lg:col-span-7 mq-card p-6 space-y-4">
            <div className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-teal-600" />
              <h2 className="text-base font-bold text-navy-900">Clinical Encounter Record</h2>
            </div>

            <div>
              <label className="mq-label">Clinical Assessment / Diagnosis</label>
              <input
                value={diagnosis}
                onChange={(e) => setDiagnosis(e.target.value)}
                placeholder="e.g., Essential hypertension, stable on current regimen"
                className="mq-input"
              />
            </div>

            <div>
              <label className="mq-label">Encounter Notes & Follow-Up Plan</label>
              <textarea
                rows={6}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Enter examination observations, diagnostic orders, or follow-up instructions..."
                className="mq-input"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
              <button
                type="button"
                disabled={savingRecord}
                onClick={handleSaveClinicalRecord}
                className="mq-btn-secondary"
              >
                {savingRecord ? 'Saving...' : 'Save Medical Record'}
              </button>
              <button type="button" onClick={handleComplete} className="mq-btn-teal px-6">
                <CheckCircle2 className="h-4 w-4" /> Complete Consultation
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
