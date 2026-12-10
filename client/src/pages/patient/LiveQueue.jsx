import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Clock, Radio, Users } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useHospital } from '../../context/HospitalContext';
import { getSocket } from '../../services/socket';
import TokenCard from '../../components/ui/TokenCard';
import Badge from '../../components/ui/Badge';
import { EmptyState } from '../../components/ui/States';

export default function LiveQueue() {
  const { user } = useAuth();
  const { appointments, doctors, liveQueueState, isLiveBackend } = useHospital();

  const myActive = appointments.find(
    (a) =>
      (isLiveBackend || a.patientId === (user?.id || 'pat-1')) &&
      (a.status === 'Checked-In' || a.status === 'In Consultation' || a.status === 'Confirmed')
  );

  useEffect(() => {
    if (!isLiveBackend || !myActive) return;
    const socket = getSocket();
    if (!socket) return;

    socket.emit('queue:subscribe_doctor', {
      doctorId: myActive.doctorId,
      date: myActive.date,
    });

    return () => {
      socket.emit('queue:unsubscribe_doctor', {
        doctorId: myActive.doctorId,
        date: myActive.date,
      });
    };
  }, [isLiveBackend, myActive?.doctorId, myActive?.date]);

  if (!myActive) {
    return (
      <EmptyState
        icon={Radio}
        title="No active queue session"
        description="Book an appointment to receive a digital token and track your real-time position."
        action={
          <Link to="/patient/book" className="mq-btn-primary">
            Book Appointment
          </Link>
        }
      />
    );
  }

  const doctor = doctors.find((d) => d.id === myActive.doctorId);

  const fallbackBoard = appointments
    .filter((a) => a.doctorId === myActive.doctorId && ['In Consultation', 'Checked-In', 'Confirmed'].includes(a.status))
    .sort((a, b) => (a.queuePosition ?? 99) - (b.queuePosition ?? 99))
    .map((item) => ({
      tokenNumber: item.tokenNumber,
      position: item.queuePosition ?? 99,
      estimatedWaitMinutes: item.estimatedWaitMins,
      status: item.status === 'Confirmed' ? 'Waiting' : item.status === 'Checked-In' ? 'Checked-in' : 'In consultation',
      priority: item.priority || 'Normal',
      isCurrentUser: item.id === myActive.id,
    }));

  const roomBoard =
    isLiveBackend && liveQueueState.roomBoard.length > 0 ? liveQueueState.roomBoard : fallbackBoard;

  const currentServing =
    liveQueueState.currentServingToken ||
    roomBoard.find((b) => b.status === 'In consultation')?.tokenNumber ||
    null;

  const liveQueueMe = isLiveBackend ? liveQueueState.activeQueue : null;
  const mergedAppointment = liveQueueMe
    ? {
        ...myActive,
        queuePosition: liveQueueMe.position,
        estimatedWaitMins: liveQueueMe.estimatedWaitMinutes,
        status: liveQueueMe.status || myActive.status,
      }
    : myActive;

  const patientsAhead =
    liveQueueMe?.patientsAhead ??
    (mergedAppointment.status === 'In Consultation' || mergedAppointment.status === 'In consultation'
      ? 0
      : roomBoard.filter((b) => !b.isCurrentUser && (b.status === 'In consultation' || b.position < (mergedAppointment.queuePosition || 99))).length);

  const steps = [
    { label: 'Waiting · Token Issued', done: true },
    { label: 'Checked-in at Desk', done: mergedAppointment.status !== 'Confirmed' && mergedAppointment.status !== 'Waiting' },
    { label: 'In consultation', done: mergedAppointment.status === 'In Consultation' || mergedAppointment.status === 'In consultation' },
    { label: 'Completed', done: mergedAppointment.status === 'Completed' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-900">Live Queue & Digital Token</h1>
          <p className="text-sm text-slate-500">
            Real-time synchronization with {mergedAppointment.doctorName}’s consultation room. Waiting times are approximate estimates.
          </p>
        </div>
        <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 border border-emerald-200 px-3.5 py-1.5 text-xs font-semibold text-emerald-700">
          <span className={`h-2 w-2 rounded-full ${liveQueueState.connected || !isLiveBackend ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'}`} />
          {isLiveBackend ? (liveQueueState.connected ? 'Socket.IO Live Sync' : 'Reconnecting...') : 'Live Preview'}
        </span>
      </div>

      {doctor?.delayMinutes > 0 && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <AlertCircle className="h-5 w-5 shrink-0 text-amber-600 mt-0.5" />
          <div>
            <p className="font-bold">Doctor Schedule Notice (+{doctor.delayMinutes} mins)</p>
            <p className="text-xs text-amber-800 mt-0.5">
              {doctor.delayReason || 'Slight delay in ongoing consultation. Your approximate wait has been updated automatically.'}
            </p>
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-6 space-y-6">
          <TokenCard
            appointment={mergedAppointment}
            currentServingToken={currentServing}
            patientsAhead={patientsAhead}
            doctorAvailability={doctor?.availabilityStatus}
            prediction={liveQueueMe?.prediction || null}
          />

          {/* Progress Pipeline */}
          <div className="mq-card p-6">
            <h2 className="text-sm font-bold text-navy-900 mb-4">Queue Progress</h2>
            <div className="space-y-3">
              {steps.map((step, idx) => (
                <div key={step.label} className="flex items-center gap-3">
                  <div
                    className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${
                      step.done
                        ? 'bg-teal-600 text-white'
                        : 'bg-slate-100 text-slate-400 border border-slate-200'
                    }`}
                  >
                    {step.done ? <CheckCircle2 className="h-4 w-4" /> : idx + 1}
                  </div>
                  <span className={`text-sm font-semibold ${step.done ? 'text-navy-900' : 'text-slate-400'}`}>
                    {step.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Anonymized Live Room Queue Board */}
        <div className="lg:col-span-6 mq-card p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-base font-bold text-navy-900">
                {mergedAppointment.room} · Live Token Board
              </h2>
              <p className="text-xs text-slate-500">
                {mergedAppointment.doctorName} ({mergedAppointment.department}) · Status:{' '}
                <strong className="text-navy-700">{doctor?.availabilityStatus || 'Available'}</strong>
              </p>
            </div>
            <div className="flex items-center gap-1.5 text-xs font-semibold text-teal-700 bg-teal-50 px-3 py-1.5 rounded-xl">
              <Users className="h-3.5 w-3.5" />
              {roomBoard.length} active
            </div>
          </div>

          <div className="space-y-2.5">
            {roomBoard.map((item) => {
              const isMe = item.isCurrentUser || item.tokenNumber === mergedAppointment.tokenNumber;
              return (
                <div
                  key={item.tokenNumber}
                  className={`flex items-center justify-between rounded-xl border px-4 py-3 ${
                    isMe
                      ? 'border-teal-400 bg-teal-50/70 ring-2 ring-teal-500/15'
                      : 'border-slate-100 bg-slate-50/70'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-sm font-bold text-navy-900">{item.tokenNumber}</span>
                    <div>
                      <p className="text-xs font-bold text-navy-900">
                        {isMe ? 'Your Token' : 'Queued Patient'}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {item.position === 0 ? 'Currently in Room' : `Queue Position #${item.position}`}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    {item.status !== 'In consultation' && item.estimatedWaitMinutes != null && (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-600">
                        <Clock className="h-3.5 w-3.5 text-teal-600" />
                        ~{item.estimatedWaitMinutes}m
                      </span>
                    )}
                    <Badge status={item.status} dot />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
