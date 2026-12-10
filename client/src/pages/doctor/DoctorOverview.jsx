import { Link } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, Clock, Play, Stethoscope, Users } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useHospital } from '../../context/HospitalContext';
import StatCard from '../../components/ui/StatCard';
import Badge from '../../components/ui/Badge';
import { EmptyState, LoadingSkeleton } from '../../components/ui/States';

export default function DoctorOverview() {
  const { user } = useAuth();
  const { doctors, appointments, loading, startConsultation, completeConsultation, updateDoctorStatus } = useHospital();

  const doctor =
    doctors.find((d) => d.userId === user?.id || d.id === user?.doctorProfile?._id) || doctors[0];

  if (loading && !doctor) return <LoadingSkeleton rows={4} />;
  if (!doctor) {
    return (
      <EmptyState
        icon={Stethoscope}
        title="Doctor profile not linked"
        description="Your doctor profile could not be loaded. Contact hospital administration."
      />
    );
  }

  const myApts = appointments.filter((a) => a.doctorId === doctor.id);
  const inConsultation = myApts.find((a) => a.status === 'In Consultation');
  const waitingQueue = myApts.filter((a) => a.status === 'Checked-In' || a.status === 'Confirmed');
  const completedToday = myApts.filter((a) => a.status === 'Completed').length;
  const nextPatient = myApts.find((a) => a.status === 'Checked-In') || waitingQueue[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-900">{doctor.name}</h1>
          <p className="text-sm text-slate-500">
            {doctor.department} · {doctor.room} · Average {doctor.avgConsultMins} mins/consultation
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Badge status={doctor.availabilityStatus} dot />
          <select
            value={doctor.availabilityStatus}
            onChange={(e) => updateDoctorStatus(doctor.id, e.target.value)}
            className="mq-input w-auto py-1.5 text-xs font-semibold"
          >
            <option value="Available">Set Available</option>
            <option value="In Consultation">Set In Consultation</option>
            <option value="On Break">Set On Break</option>
          </select>
        </div>
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Patients In Queue"
          value={waitingQueue.length}
          subtitle="Checked-in & confirmed today"
          icon={Users}
          accent="teal"
        />
        <StatCard
          title="Completed Visits"
          value={completedToday}
          subtitle="Today's consultations"
          icon={CheckCircle2}
          accent="navy"
        />
        <StatCard
          title="Avg. Consult Time"
          value={`${doctor.avgConsultMins} mins`}
          subtitle="Target: 15 mins"
          icon={Clock}
          accent="ice"
        />
        <StatCard
          title="Reported Delay"
          value={doctor.delayMinutes > 0 ? `+${doctor.delayMinutes} mins` : 'On Time'}
          subtitle={doctor.delayMinutes > 0 ? 'Patients notified' : 'Zero delay'}
          icon={AlertTriangle}
          accent="amber"
        />
      </div>

      {/* Active Consultation & Queue Snapshot */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-6 mq-card p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-navy-700 text-white">
                <Stethoscope className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-base font-bold text-navy-900">Current Consultation</h2>
                <p className="text-xs text-slate-500">{doctor.room}</p>
              </div>
            </div>
            <Link to="/doctor/consultation" className="text-xs font-semibold text-teal-600 hover:text-teal-700">
              Full Workspace →
            </Link>
          </div>

          {inConsultation ? (
            <div className="rounded-2xl border border-teal-200 bg-teal-50/50 p-5 space-y-4">
              <div className="flex items-start justify-between">
                <div>
                  <span className="font-mono text-xs font-bold text-teal-700">{inConsultation.tokenNumber}</span>
                  <h3 className="text-lg font-bold text-navy-900">{inConsultation.patientName}</h3>
                  <p className="text-xs text-slate-600">MRN: {inConsultation.patientMrn} · Slot {inConsultation.timeSlot}</p>
                </div>
                <Badge status="In Consultation" dot />
              </div>
              <p className="text-sm text-slate-700 bg-white rounded-xl p-3 border border-teal-100">
                <strong>Chief Reason:</strong> {inConsultation.reason}
              </p>
              <button
                type="button"
                onClick={() => completeConsultation(inConsultation.id, doctor.id)}
                className="mq-btn-teal w-full"
              >
                <CheckCircle2 className="h-4 w-4" /> Complete Consultation
              </button>
            </div>
          ) : nextPatient ? (
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 space-y-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Ready To Call Next</p>
                <h3 className="mt-1 text-lg font-bold text-navy-900">
                  {nextPatient.tokenNumber} · {nextPatient.patientName}
                </h3>
                <p className="text-xs text-slate-600">{nextPatient.reason}</p>
              </div>
              <button
                type="button"
                onClick={() => startConsultation(nextPatient.id, doctor.id)}
                className="mq-btn-primary w-full"
              >
                <Play className="h-4 w-4" /> Start Consultation
              </button>
            </div>
          ) : (
            <div className="py-8 text-center text-sm text-slate-500">
              No patients currently waiting in your queue.
            </div>
          )}
        </div>

        <div className="lg:col-span-6 mq-card p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <h2 className="text-base font-bold text-navy-900">Today's Patient Queue</h2>
            <Link to="/doctor/queue" className="text-xs font-semibold text-navy-700 hover:text-teal-600">
              Manage Queue →
            </Link>
          </div>
          <div className="space-y-2.5">
            {waitingQueue.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-500">All queued patients have been seen.</p>
            ) : (
              waitingQueue.slice(0, 4).map((apt) => (
                <div key={apt.id} className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-3">
                  <div>
                    <p className="text-sm font-bold text-navy-900">
                      <span className="font-mono text-teal-700 mr-2">{apt.tokenNumber}</span>
                      {apt.patientName}
                    </p>
                    <p className="text-xs text-slate-500">
                      {apt.timeSlot} · {apt.type}
                    </p>
                  </div>
                  <Badge status={apt.status} dot />
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
