import { CheckCircle2, Clock, Play, Users } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useHospital } from '../../context/HospitalContext';
import Badge from '../../components/ui/Badge';
import { EmptyState, LoadingSkeleton } from '../../components/ui/States';

export default function DoctorQueue() {
  const { user } = useAuth();
  const { doctors, appointments, loading, startConsultation, completeConsultation } = useHospital();

  const doctor =
    doctors.find((d) => d.userId === user?.id || d.id === user?.doctorProfile?._id) || doctors[0];

  if (loading && !doctor) return <LoadingSkeleton rows={3} />;
  if (!doctor) return <EmptyState icon={Users} title="Doctor profile unavailable" />;

  const todayAppointments = appointments.filter(
    (a) => a.doctorId === doctor.id && ['In Consultation', 'Checked-In', 'Confirmed'].includes(a.status)
  );
  const activeConsult = todayAppointments.find((a) => a.status === 'In Consultation');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-navy-900">Today's Appointments & Patient Queue</h1>
        <p className="text-sm text-slate-500">
          Call the next checked-in patient or complete your ongoing consultation.
        </p>
      </div>

      {todayAppointments.length === 0 ? (
        <EmptyState
          icon={Users}
          title="Queue is clear"
          description="There are no remaining scheduled or walk-in patients waiting today."
        />
      ) : (
        <div className="space-y-3">
          {todayAppointments.map((apt) => (
            <div
              key={apt.id}
              className={`mq-card p-5 flex flex-col gap-4 md:flex-row md:items-center md:justify-between ${
                apt.status === 'In Consultation' ? 'border-teal-400 bg-teal-50/30 ring-2 ring-teal-500/15' : ''
              }`}
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="rounded-lg bg-navy-800 px-2.5 py-1 font-mono text-xs font-bold text-white">
                    {apt.tokenNumber}
                  </span>
                  <h3 className="text-base font-bold text-navy-900">{apt.patientName}</h3>
                  <Badge status={apt.status} dot />
                  <Badge status={apt.type} />
                </div>
                <p className="text-sm text-slate-600">{apt.reason}</p>
                <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
                  <span>MRN: {apt.patientMrn}</span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" /> Slot: {apt.timeSlot}
                  </span>
                  {apt.checkedInAt && <span>Checked in at {apt.checkedInAt}</span>}
                </div>
              </div>

              <div className="flex items-center gap-2">
                {apt.status === 'In Consultation' ? (
                  <button
                    type="button"
                    onClick={() => completeConsultation(apt.id, doctor.id)}
                    className="mq-btn-teal"
                  >
                    <CheckCircle2 className="h-4 w-4" /> Complete Consultation
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={Boolean(activeConsult)}
                    onClick={() => startConsultation(apt.id, doctor.id)}
                    title={activeConsult ? 'Complete current consultation first' : 'Start consultation'}
                    className="mq-btn-primary"
                  >
                    <Play className="h-4 w-4" /> Start Consultation
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
