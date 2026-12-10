import { Link } from 'react-router-dom';
import { CalendarPlus, CheckCircle2, ClipboardList, UserCheck, UserPlus, Users } from 'lucide-react';
import { useHospital } from '../../context/HospitalContext';
import StatCard from '../../components/ui/StatCard';
import Badge from '../../components/ui/Badge';

export default function ReceptionistOverview() {
  const { appointments, doctors, patients, checkInPatient } = useHospital();

  const awaitingCheckIn = appointments.filter((a) => a.status === 'Confirmed');
  const activeQueue = appointments.filter((a) => a.status === 'Checked-In' || a.status === 'In Consultation');
  const walkIns = appointments.filter((a) => a.type === 'Walk-In');

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-900">Front-Desk Operations</h1>
          <p className="text-sm text-slate-500">
            Manage patient arrivals, walk-in triage, token generation, and clinic queues.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link to="/receptionist/register" className="mq-btn-secondary">
            <UserPlus className="h-4 w-4" /> Walk-In Registration
          </Link>
          <Link to="/receptionist/book" className="mq-btn-teal">
            <CalendarPlus className="h-4 w-4" /> Book & Issue Token
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Awaiting Check-In"
          value={awaitingCheckIn.length}
          subtitle="Confirmed arrivals pending"
          icon={UserCheck}
          accent="amber"
        />
        <StatCard
          title="Active Clinic Queue"
          value={activeQueue.length}
          subtitle="Checked-in & in room"
          icon={ClipboardList}
          accent="teal"
        />
        <StatCard
          title="Walk-In Patients"
          value={walkIns.length}
          subtitle="Issued walk-in tokens"
          icon={UserPlus}
          accent="ice"
        />
        <StatCard
          title="Registered Patients"
          value={patients.length}
          subtitle="Total active records"
          icon={Users}
          accent="navy"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Pending Check-Ins */}
        <div className="lg:col-span-7 mq-card p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <h2 className="text-base font-bold text-navy-900">Arrivals Ready for Check-In</h2>
            <Link to="/receptionist/queues" className="text-xs font-semibold text-teal-600 hover:text-teal-700">
              Full Queue Desk →
            </Link>
          </div>
          {awaitingCheckIn.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">All scheduled arrivals are checked in.</p>
          ) : (
            <div className="space-y-3">
              {awaitingCheckIn.map((apt) => (
                <div key={apt.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-navy-800">{apt.tokenNumber}</span>
                      <span className="text-sm font-bold text-navy-900">{apt.patientName}</span>
                    </div>
                    <p className="text-xs text-slate-500">
                      {apt.doctorName} ({apt.department}) · Slot {apt.timeSlot}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => checkInPatient(apt.id)}
                    className="mq-btn-primary text-xs py-2"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> Check In
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Live Doctor Status Board */}
        <div className="lg:col-span-5 mq-card p-6 space-y-4">
          <h2 className="border-b border-slate-100 pb-4 text-base font-bold text-navy-900">
            Clinic Room Status
          </h2>
          <div className="space-y-3">
            {doctors.map((doc) => (
              <div key={doc.id} className="flex items-center justify-between rounded-xl border border-slate-100 p-3">
                <div>
                  <p className="text-sm font-bold text-navy-900">{doc.name}</p>
                  <p className="text-xs text-slate-500">
                    {doc.department} · {doc.room}
                  </p>
                </div>
                <div className="text-right space-y-1">
                  <Badge status={doc.availabilityStatus} dot />
                  {doc.delayMinutes > 0 && (
                    <p className="text-[11px] font-semibold text-amber-600">+{doc.delayMinutes}m delay</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
