import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, CalendarClock, CheckCircle2, MapPin, RefreshCw, Sparkles, XCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useHospital } from '../../context/HospitalContext';
import { useLanguage } from '../../context/LanguageContext';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';
import { EmptyState } from '../../components/ui/States';

export default function PatientAppointments() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const {
    appointments,
    doctors,
    waitlistEntries,
    rescheduleOffers,
    isLiveBackend,
    cancelAppointment,
    rescheduleAppointment,
    acceptWaitlistOffer,
    rejectWaitlistOffer,
    respondRescheduleOffer,
  } = useHospital();

  const [tab, setTab] = useState('upcoming');
  const [rescheduleTarget, setRescheduleTarget] = useState(null);
  const [newDate, setNewDate] = useState(new Date().toISOString().slice(0, 10));
  const [newSlot, setNewSlot] = useState('');

  const myApts = isLiveBackend
    ? appointments
    : appointments.filter((a) => a.patientId === (user?.id || 'pat-1'));
  const upcoming = myApts.filter((a) => ['Confirmed', 'Checked-In', 'In Consultation'].includes(a.status));
  const history = myApts.filter((a) => ['Completed', 'Cancelled', 'No-Show'].includes(a.status));

  const visibleList = tab === 'upcoming' ? upcoming : history;
  const targetDoctor = rescheduleTarget ? doctors.find((d) => d.id === rescheduleTarget.doctorId) : null;

  const handleConfirmReschedule = async (e) => {
    e.preventDefault();
    if (!rescheduleTarget || !newSlot) return;
    await rescheduleAppointment(rescheduleTarget.id, newDate, newSlot);
    setRescheduleTarget(null);
    setNewSlot('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-900">My Appointments</h1>
          <p className="text-sm text-slate-500">
            Manage upcoming consultations, smart reschedule offers, waiting list slots, and past visits.
          </p>
        </div>
        <Link to="/patient/book" className="mq-btn-teal">
          + Book New Appointment
        </Link>
      </div>

      {/* Smart Reschedule & Waiting List Offers */}
      {(rescheduleOffers.length > 0 || waitlistEntries.length > 0) && (
        <div className="space-y-3">
          <h2 className="flex items-center gap-2 text-sm font-bold text-navy-900">
            <Sparkles className="h-4 w-4 text-teal-600" />
            {t('waitlist.activeOffers')}
          </h2>

          {rescheduleOffers.map((offer) => (
            <div key={offer._id} className="mq-card border-amber-300 bg-amber-50/40 p-5 space-y-3">
              <div>
                <p className="text-sm font-bold text-navy-900">
                  Schedule Change Notice · {offer.appointment?.tokenNumber}
                </p>
                <p className="text-xs text-slate-600 mt-0.5">{offer.reason}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {(offer.recommendedOptions || []).map((opt, idx) => (
                  <button
                    key={`${opt.date}-${opt.timeSlot}-${idx}`}
                    type="button"
                    onClick={() => respondRescheduleOffer(offer._id, 'accept', idx)}
                    className="mq-btn-teal text-xs py-2"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Confirm {opt.doctorName} · {opt.date} {opt.timeSlot}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => respondRescheduleOffer(offer._id, 'decline', 0)}
                  className="mq-btn-secondary text-xs py-2"
                >
                  {t('waitlist.declineOffer')}
                </button>
              </div>
            </div>
          ))}

          {waitlistEntries.map((entry) => (
            <div key={entry._id} className="mq-card p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-navy-900">
                    {entry.doctor?.user?.name || 'Specialist'} ({entry.department?.name || 'Clinic'})
                  </span>
                  <Badge status={entry.status === 'Offered' ? 'Available' : 'Scheduled'} />
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  {entry.status === 'Offered'
                    ? `Cancelled slot open: ${entry.offeredDate} at ${entry.offeredSlot}`
                    : `Preferred date: ${entry.preferredDate} · Status: ${entry.status}`}
                </p>
              </div>
              {entry.status === 'Offered' && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => acceptWaitlistOffer(entry._id)}
                    className="mq-btn-teal text-xs py-2"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> {t('waitlist.acceptOffer')}
                  </button>
                  <button
                    type="button"
                    onClick={() => rejectWaitlistOffer(entry._id)}
                    className="mq-btn-secondary text-xs py-2"
                  >
                    {t('waitlist.declineOffer')}
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Tabs */}
      <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
        <button
          type="button"
          onClick={() => setTab('upcoming')}
          className={`rounded-lg px-4 py-2 text-xs font-bold transition-colors ${
            tab === 'upcoming' ? 'bg-navy-700 text-white' : 'text-slate-600 hover:text-navy-900'
          }`}
        >
          Upcoming ({upcoming.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('history')}
          className={`rounded-lg px-4 py-2 text-xs font-bold transition-colors ${
            tab === 'history' ? 'bg-navy-700 text-white' : 'text-slate-600 hover:text-navy-900'
          }`}
        >
          Appointment History ({history.length})
        </button>
      </div>

      {visibleList.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title={tab === 'upcoming' ? 'No upcoming appointments' : 'No appointment history yet'}
          description="Book an appointment with any MediQueue specialist in seconds."
          action={
            <Link to="/patient/book" className="mq-btn-primary">
              Book Appointment
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {visibleList.map((apt) => (
            <div key={apt.id} className="mq-card p-5 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="rounded-lg bg-navy-50 px-2.5 py-1 font-mono text-xs font-bold text-navy-800">
                    {apt.tokenNumber}
                  </span>
                  <h3 className="text-base font-bold text-navy-900">{apt.doctorName}</h3>
                  <Badge status={apt.status} dot />
                </div>
                <p className="text-sm text-slate-600">
                  {apt.department} · {apt.reason}
                </p>
                <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 pt-1">
                  <span className="inline-flex items-center gap-1">
                    <CalendarClock className="h-3.5 w-3.5 text-teal-600" />
                    {apt.date} at <strong>{apt.timeSlot}</strong>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-navy-500" /> {apt.room}
                  </span>
                </div>
              </div>

              {tab === 'upcoming' && apt.status !== 'In Consultation' && (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setRescheduleTarget(apt);
                      setNewDate(apt.date);
                      setNewSlot('');
                    }}
                    className="mq-btn-secondary text-xs"
                  >
                    <RefreshCw className="h-3.5 w-3.5" /> Reschedule
                  </button>
                  <button
                    type="button"
                    onClick={() => cancelAppointment(apt.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition-colors"
                  >
                    <XCircle className="h-3.5 w-3.5" /> Cancel
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Reschedule Modal */}
      <Modal
        isOpen={Boolean(rescheduleTarget)}
        onClose={() => setRescheduleTarget(null)}
        title="Reschedule Appointment"
        subtitle={rescheduleTarget ? `${rescheduleTarget.doctorName} · ${rescheduleTarget.tokenNumber}` : ''}
      >
        <form onSubmit={handleConfirmReschedule} className="space-y-4">
          <div>
            <label className="mq-label">New Date</label>
            <input
              type="date"
              value={newDate}
              min={new Date().toISOString().slice(0, 10)}
              onChange={(e) => setNewDate(e.target.value)}
              className="mq-input"
              required
            />
          </div>
          <div>
            <label className="mq-label">Select New Time Slot</label>
            <div className="grid grid-cols-3 gap-2">
              {(targetDoctor?.slots || ['09:30 AM', '10:30 AM', '02:00 PM', '03:15 PM']).map((slot) => (
                <button
                  key={slot}
                  type="button"
                  onClick={() => setNewSlot(slot)}
                  className={`rounded-xl border px-3 py-2 text-xs font-semibold transition-all ${
                    newSlot === slot
                      ? 'border-teal-600 bg-teal-600 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-navy-400'
                  }`}
                >
                  {slot}
                </button>
              ))}
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setRescheduleTarget(null)} className="mq-btn-secondary">
              Close
            </button>
            <button type="submit" disabled={!newSlot} className="mq-btn-primary">
              Save New Slot
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
