import { useState } from 'react';
import { AlertTriangle, Coffee, Plus, Radio } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useHospital } from '../../context/HospitalContext';
import Badge from '../../components/ui/Badge';
import { EmptyState, LoadingSkeleton } from '../../components/ui/States';

export default function DoctorSchedule() {
  const { user } = useAuth();
  const {
    doctors,
    breaks,
    loading,
    updateDoctorStatus,
    reportDoctorDelay,
    addDoctorBreak,
    toggleBreakActive,
  } = useHospital();

  const doctor =
    doctors.find((d) => d.userId === user?.id || d.id === user?.doctorProfile?._id) || doctors[0];

  const [delayMins, setDelayMins] = useState(10);
  const [delayReason, setDelayReason] = useState('Extended diagnostic review in current consultation');
  const [breakLabel, setBreakLabel] = useState('Short Clinical Break');
  const [breakStart, setBreakStart] = useState('04:00 PM');
  const [breakEnd, setBreakEnd] = useState('04:20 PM');

  if (loading && !doctor) return <LoadingSkeleton rows={3} />;
  if (!doctor) return <EmptyState icon={Radio} title="Doctor profile unavailable" />;

  const myBreaks = breaks.filter((b) => b.doctorId === doctor.id);

  const handleDelaySubmit = (e) => {
    e.preventDefault();
    reportDoctorDelay(doctor.id, delayMins, delayReason);
  };

  const handleBreakSubmit = (e) => {
    e.preventDefault();
    if (!breakLabel.trim()) return;
    addDoctorBreak(doctor.id, breakLabel, breakStart, breakEnd);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-navy-900">Availability, Breaks & Delays</h1>
        <p className="text-sm text-slate-500">
          Keep receptionists and queued patients informed in real time.
        </p>
      </div>

      {/* Availability Status Switcher */}
      <div className="mq-card p-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-ice-100 text-navy-700">
            <Radio className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Live Clinic Status</p>
            <div className="mt-1 flex items-center gap-2">
              <span className="text-base font-bold text-navy-900">{doctor.room}</span>
              <Badge status={doctor.availabilityStatus} dot />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {['Available', 'In Consultation', 'On Break'].map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => updateDoctorStatus(doctor.id, status)}
              className={`rounded-xl border px-4 py-2 text-xs font-bold transition-all ${
                doctor.availabilityStatus === status
                  ? 'border-navy-700 bg-navy-700 text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Manage Breaks */}
        <div className="mq-card p-6 space-y-5">
          <div className="flex items-center gap-2">
            <Coffee className="h-5 w-5 text-teal-600" />
            <h2 className="text-base font-bold text-navy-900">Manage Breaks</h2>
          </div>

          <div className="space-y-2.5">
            {myBreaks.map((brk) => (
              <div key={brk.id} className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-4 py-3">
                <div>
                  <p className="text-sm font-bold text-navy-900">{brk.label}</p>
                  <p className="text-xs text-slate-500">
                    {brk.start} – {brk.end}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => toggleBreakActive(brk.id, doctor.id)}
                  className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition-colors ${
                    brk.active
                      ? 'bg-amber-500 text-white'
                      : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {brk.active ? 'End Break' : 'Start Break'}
                </button>
              </div>
            ))}
          </div>

          <form onSubmit={handleBreakSubmit} className="border-t border-slate-100 pt-4 space-y-3">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Schedule New Break</p>
            <input
              value={breakLabel}
              onChange={(e) => setBreakLabel(e.target.value)}
              placeholder="Break label"
              className="mq-input"
              required
            />
            <div className="grid grid-cols-2 gap-3">
              <input value={breakStart} onChange={(e) => setBreakStart(e.target.value)} className="mq-input" />
              <input value={breakEnd} onChange={(e) => setBreakEnd(e.target.value)} className="mq-input" />
            </div>
            <button type="submit" className="mq-btn-secondary w-full">
              <Plus className="h-4 w-4" /> Add Break Window
            </button>
          </form>
        </div>

        {/* Report Consultation Delays */}
        <form onSubmit={handleDelaySubmit} className="mq-card p-6 space-y-4">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-amber-500" />
            <h2 className="text-base font-bold text-navy-900">Report Consultation Delay</h2>
          </div>
          <p className="text-xs text-slate-500">
            Reporting a delay automatically recalculates wait times and sends live notifications to patients waiting in your queue.
          </p>

          <div>
            <label className="mq-label">Delay Duration (Minutes)</label>
            <div className="grid grid-cols-4 gap-2">
              {[5, 10, 15, 30].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setDelayMins(m)}
                  className={`rounded-xl border py-2 text-xs font-bold transition-colors ${
                    delayMins === m
                      ? 'border-amber-500 bg-amber-50 text-amber-800'
                      : 'border-slate-200 bg-white text-slate-700'
                  }`}
                >
                  +{m} min
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mq-label">Reason (Visible in Queue Alert)</label>
            <textarea
              rows={3}
              value={delayReason}
              onChange={(e) => setDelayReason(e.target.value)}
              className="mq-input"
              required
            />
          </div>

          <button type="submit" className="mq-btn-primary w-full">
            Broadcast +{delayMins} Min Delay
          </button>
        </form>
      </div>
    </div>
  );
}
